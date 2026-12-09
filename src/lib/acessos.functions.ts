import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Fluxo de acesso ao painel do delivery:
 * 1. A pessoa entra (Google ou e-mail e senha). Se ainda não é atendente de
 *    nenhuma unidade, o painel mostra a tela "Solicitar acesso".
 * 2. Ela escolhe a unidade e envia → fica registrada como "pendente" em
 *    delivery_solicitacoes_acesso.
 * 3. O administrador da rede (e-mails em ADMINS_DA_REDE) aprova em /acessos,
 *    escolhendo unidade e papel → vira linha em `atendentes`. Ou recusa.
 *
 * Toda leitura/escrita da tabela de solicitações passa pelo service role
 * aqui no servidor; o cliente nunca acessa a tabela direto.
 */
const ADMINS_DA_REDE = ["deubsrd@gmail.com"];

function emailDoToken(claims: unknown): string {
  const email = (claims as { email?: unknown } | null)?.email;
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function ehAdminDaRede(email: string): boolean {
  return ADMINS_DA_REDE.includes(email.trim().toLowerCase());
}

export type StatusSolicitacao = "pendente" | "aprovado" | "recusado";

export type UnidadeOpcao = { id: string; nome: string; cidade: string };

export type MeuAcesso = {
  vinculado: boolean;
  adminDaRede: boolean;
  email: string;
  nomeSugerido: string;
  solicitacao: { status: StatusSolicitacao; unidade_id: string | null; nome: string } | null;
  unidades: UnidadeOpcao[];
};

function normalizarStatus(status: string): StatusSolicitacao {
  return status === "aprovado" || status === "recusado" ? status : "pendente";
}

async function listarUnidades(): Promise<UnidadeOpcao[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("delivery_unidades")
    .select("id, nome, cidade")
    .order("nome");
  if (error) throw new Error("Não foi possível carregar as unidades.");
  return data ?? [];
}

/** Situação do usuário logado: já é atendente? tem pedido de acesso? */
export const meuAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MeuAcesso> => {
    const email = emailDoToken(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: atendente } = await supabaseAdmin
      .from("atendentes")
      .select("id")
      .eq("id", context.userId)
      .maybeSingle();

    const { data: solicitacao } = await supabaseAdmin
      .from("delivery_solicitacoes_acesso")
      .select("status, unidade_id, nome")
      .eq("user_id", context.userId)
      .maybeSingle();

    let nomeSugerido = "";
    if (!atendente) {
      const { data: userData } = await supabaseAdmin.auth.admin.getUserById(context.userId);
      const meta = (userData.user?.user_metadata ?? {}) as Record<string, unknown>;
      const candidato = meta["full_name"] ?? meta["name"] ?? meta["nome"];
      nomeSugerido = typeof candidato === "string" ? candidato : "";
    }

    return {
      vinculado: Boolean(atendente),
      adminDaRede: ehAdminDaRede(email),
      email,
      nomeSugerido,
      solicitacao: solicitacao
        ? {
            status: normalizarStatus(solicitacao.status),
            unidade_id: solicitacao.unidade_id,
            nome: solicitacao.nome,
          }
        : null,
      unidades: atendente ? [] : await listarUnidades(),
    };
  });

/** Registra (ou renova, se foi recusada) o pedido de acesso do usuário logado. */
export const solicitarAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        nome: z.string().trim().min(2).max(120),
        unidade_id: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const email = emailDoToken(context.claims);
    if (!email) throw new Error("Não foi possível identificar seu e-mail.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: unidade } = await supabaseAdmin
      .from("delivery_unidades")
      .select("id")
      .eq("id", data.unidade_id)
      .maybeSingle();
    if (!unidade) throw new Error("Unidade não encontrada.");

    const { error } = await supabaseAdmin.from("delivery_solicitacoes_acesso").upsert(
      {
        user_id: context.userId,
        email,
        nome: data.nome,
        unidade_id: data.unidade_id,
        status: "pendente",
        criado_em: new Date().toISOString(),
        decidido_em: null,
        decidido_por: null,
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error("Não foi possível registrar sua solicitação.");
    return { ok: true };
  });

export type SolicitacaoAcesso = {
  user_id: string;
  email: string;
  nome: string;
  unidade_id: string | null;
  unidade_nome: string | null;
  status: StatusSolicitacao;
  criado_em: string;
  decidido_em: string | null;
  decidido_por: string | null;
};

function exigirAdminDaRede(claims: unknown): string {
  const email = emailDoToken(claims);
  if (!ehAdminDaRede(email)) throw new Error("Só o administrador da rede pode fazer isso.");
  return email;
}

/** Lista para a tela /acessos (só administrador da rede). */
export const listarSolicitacoesAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{ solicitacoes: SolicitacaoAcesso[]; unidades: UnidadeOpcao[] }> => {
      exigirAdminDaRede(context.claims);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin
        .from("delivery_solicitacoes_acesso")
        .select("user_id, email, nome, unidade_id, status, criado_em, decidido_em, decidido_por")
        .order("criado_em", { ascending: false })
        .limit(200);
      if (error) throw new Error("Não foi possível carregar as solicitações.");

      const unidades = await listarUnidades();
      const nomePorId = new Map(unidades.map((u) => [u.id, `${u.nome} · ${u.cidade}`]));

      return {
        unidades,
        solicitacoes: (data ?? []).map((s) => ({
          ...s,
          status: normalizarStatus(s.status),
          unidade_nome: s.unidade_id ? (nomePorId.get(s.unidade_id) ?? null) : null,
        })),
      };
    },
  );

/** Quantas solicitações estão esperando (badge do menu). */
export const contarSolicitacoesPendentes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<number> => {
    if (!ehAdminDaRede(emailDoToken(context.claims))) return 0;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin
      .from("delivery_solicitacoes_acesso")
      .select("user_id", { count: "exact", head: true })
      .eq("status", "pendente");
    return count ?? 0;
  });

/** Aprova (criando o vínculo de atendente) ou recusa uma solicitação. */
export const decidirSolicitacaoAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        aprovar: z.boolean(),
        unidade_id: z.string().uuid().optional(),
        role: z.enum(["atendente", "admin"]).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const quemDecidiu = exigirAdminDaRede(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: solicitacao } = await supabaseAdmin
      .from("delivery_solicitacoes_acesso")
      .select("user_id, nome, email")
      .eq("user_id", data.user_id)
      .maybeSingle();
    if (!solicitacao) throw new Error("Solicitação não encontrada.");

    if (data.aprovar) {
      if (!data.unidade_id) throw new Error("Escolha a unidade para aprovar o acesso.");
      const { error: errAtendente } = await supabaseAdmin.from("atendentes").upsert(
        {
          id: data.user_id,
          nome: solicitacao.nome || solicitacao.email,
          unidade_id: data.unidade_id,
          role: data.role ?? "atendente",
        },
        { onConflict: "id" },
      );
      if (errAtendente) throw new Error("Não foi possível criar o acesso da atendente.");
    }

    const { error } = await supabaseAdmin
      .from("delivery_solicitacoes_acesso")
      .update({
        status: data.aprovar ? "aprovado" : "recusado",
        ...(data.aprovar && data.unidade_id ? { unidade_id: data.unidade_id } : {}),
        decidido_em: new Date().toISOString(),
        decidido_por: quemDecidiu,
      })
      .eq("user_id", data.user_id);
    if (error) throw new Error("Não foi possível salvar a decisão.");
    return { ok: true };
  });
