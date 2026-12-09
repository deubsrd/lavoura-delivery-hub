import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, Loader2, Mail, X } from "lucide-react";
import { toast } from "sonner";

import {
  decidirSolicitacaoAcesso,
  listarSolicitacoesAcesso,
  meuAcesso,
  type SolicitacaoAcesso,
  type UnidadeOpcao,
} from "@/lib/acessos.functions";
import { PaginaHeader } from "@/components/pagina-header";
import { AcessoRestrito } from "@/components/acesso-restrito";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatarDataHora } from "@/lib/lavoura";

export const Route = createFileRoute("/_authenticated/acessos")({
  head: () => ({
    meta: [{ title: "Acessos — Lavoura" }, { name: "robots", content: "noindex" }],
  }),
  component: AcessosPage,
});

const SELECT =
  "h-10 w-full cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none";

function AcessosPage() {
  const meuAcessoFn = useServerFn(meuAcesso);
  const listarFn = useServerFn(listarSolicitacoesAcesso);
  const acesso = useQuery({ queryKey: ["meu-acesso"], queryFn: () => meuAcessoFn() });
  const lista = useQuery({
    queryKey: ["solicitacoes-acesso"],
    queryFn: () => listarFn(),
    enabled: Boolean(acesso.data?.adminDaRede),
    refetchInterval: 30_000,
  });

  if (acesso.isLoading) {
    return <main className="p-8 text-center text-sm text-muted-foreground">Carregando…</main>;
  }
  if (!acesso.data?.adminDaRede) return <AcessoRestrito />;

  const solicitacoes = lista.data?.solicitacoes ?? [];
  const pendentes = solicitacoes.filter((s) => s.status === "pendente");
  const decididas = solicitacoes.filter((s) => s.status !== "pendente");

  return (
    <main className="stagger-children mx-auto max-w-3xl space-y-8 px-5 py-8">
      <PaginaHeader
        titulo="Acessos"
        descricao="Quem entrou no painel pelo Google ou por e-mail e pediu acesso. Aprove escolhendo a unidade e o papel."
        acoes={
          acesso.data.vinculado ? null : (
            <Link to="/painel" className="text-sm font-bold text-lavoura-terracotta underline">
              Voltar ao painel
            </Link>
          )
        }
      />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-black tracking-wide uppercase">
          <span className="pulse-soft size-2.5 rounded-full bg-lavoura-terracotta" />
          Aguardando aprovação
          <span className="grid h-6 min-w-6 place-items-center rounded-full bg-lavoura-forest px-2 text-xs text-white">
            {pendentes.length}
          </span>
        </h2>

        {lista.isLoading ? (
          <div className="shine h-32 rounded-2xl bg-secondary" />
        ) : lista.isError ? (
          <p className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {lista.error instanceof Error ? lista.error.message : "Erro ao carregar."}
          </p>
        ) : pendentes.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Nenhuma solicitação pendente. Quando alguém pedir acesso, aparece aqui.
          </p>
        ) : (
          pendentes.map((s, i) => (
            <CartaoSolicitacao
              key={s.user_id}
              solicitacao={s}
              unidades={lista.data?.unidades ?? []}
              atraso={i * 0.06}
            />
          ))
        )}
      </section>

      {decididas.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-black tracking-wide uppercase">Histórico</h2>
          <div className="card-elevated divide-y border border-border/60">
            {decididas.map((s) => (
              <div
                key={s.user_id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-bold">{s.nome || s.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.email}
                    {s.unidade_nome ? ` · ${s.unidade_nome}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {s.decidido_em ? (
                    <span className="text-xs text-muted-foreground">
                      {formatarDataHora(s.decidido_em)}
                    </span>
                  ) : null}
                  <Badge
                    variant={s.status === "aprovado" ? "default" : "destructive"}
                    className="shrink-0"
                  >
                    {s.status === "aprovado" ? "Aprovado" : "Recusado"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function CartaoSolicitacao({
  solicitacao,
  unidades,
  atraso,
}: {
  solicitacao: SolicitacaoAcesso;
  unidades: UnidadeOpcao[];
  atraso: number;
}) {
  const queryClient = useQueryClient();
  const decidirFn = useServerFn(decidirSolicitacaoAcesso);
  const [unidadeId, setUnidadeId] = useState(solicitacao.unidade_id ?? "");
  const [role, setRole] = useState<"atendente" | "admin">("atendente");

  const decidir = useMutation({
    mutationFn: (aprovar: boolean) =>
      decidirFn({
        data: aprovar
          ? { user_id: solicitacao.user_id, aprovar, unidade_id: unidadeId, role }
          : { user_id: solicitacao.user_id, aprovar },
      }),
    onSuccess: (_, aprovar) => {
      toast.success(aprovar ? "Acesso aprovado." : "Solicitação recusada.");
      void queryClient.invalidateQueries({ queryKey: ["solicitacoes-acesso"] });
      void queryClient.invalidateQueries({ queryKey: ["acessos-pendentes"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar a decisão."),
  });

  return (
    <article
      className="card-in card-elevated relative overflow-hidden border border-border/60 p-5"
      style={{ animationDelay: `${atraso}s` }}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-lavoura-terracotta" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-black">{solicitacao.nome || "Sem nome"}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="size-3.5" /> {solicitacao.email}
          </p>
        </div>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="size-3.5" /> {formatarDataHora(solicitacao.criado_em)}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span>Unidade</span>
          <select
            value={unidadeId}
            onChange={(e) => setUnidadeId(e.target.value)}
            className={SELECT}
          >
            <option value="" disabled>
              Escolha a unidade
            </option>
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome} · {u.cidade}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span>Papel</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value === "admin" ? "admin" : "atendente")}
            className={SELECT}
          >
            <option value="atendente">Atendente (só pedidos)</option>
            <option value="admin">Administrador da unidade</option>
          </select>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          disabled={decidir.isPending}
          onClick={() => decidir.mutate(false)}
          className="text-destructive hover:text-destructive"
        >
          <X className="size-4" /> Recusar
        </Button>
        <Button
          variant="lavoura"
          disabled={decidir.isPending || !unidadeId}
          onClick={() => decidir.mutate(true)}
          className="h-10 px-5"
        >
          {decidir.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
          Aprovar
        </Button>
      </div>
    </article>
  );
}
