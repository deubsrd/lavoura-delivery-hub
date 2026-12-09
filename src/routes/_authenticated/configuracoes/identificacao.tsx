import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAtendenteAdmin } from "@/hooks/use-atendente-admin";
import { AcessoRestrito } from "@/components/acesso-restrito";
import { PaginaHeader } from "@/components/pagina-header";
import {
  obterHorariosUnidade,
  obterMidiaPropaganda,
  removerMidiaPropaganda,
  salvarHorariosUnidade,
  salvarIdentificacaoUnidade,
  salvarMidiaPropaganda,
  type HorarioDiaUnidade,
} from "@/lib/unidade.functions";
import { DIA_SEMANA_LABEL } from "@/lib/lavoura";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/configuracoes/identificacao")({
  head: () => ({
    meta: [{ title: "Identificação da unidade — Lavoura" }, { name: "robots", content: "noindex" }],
  }),
  component: IdentificacaoPage,
});

type Identificacao = { nome: string; cidade: string; slug: string };

function IdentificacaoPage() {
  const atendente = useAtendenteAdmin();

  if (atendente.isLoading) {
    return (
      <main className="grid min-h-[60vh] place-items-center p-8 text-sm text-muted-foreground">
        <span className="flex items-center gap-2.5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lavoura-terracotta opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-lavoura-terracotta" />
          </span>
          Carregando…
        </span>
      </main>
    );
  }
  if (!atendente.souAdmin) return <AcessoRestrito />;

  return (
    <main className="stagger-children mx-auto max-w-2xl space-y-6 px-5 py-8">
      <PaginaHeader titulo="Identificação da unidade" />
      <SecaoIdentificacao unidadeId={atendente.unidadeId!} />
      <SecaoMidiaPropaganda unidadeId={atendente.unidadeId!} />
      <SecaoHorarios />
    </main>
  );
}

function SecaoIdentificacao({ unidadeId }: { unidadeId: string }) {
  const queryClient = useQueryClient();
  const salvarIdentificacao = useServerFn(salvarIdentificacaoUnidade);

  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");

  const identificacao = useQuery({
    queryKey: ["identificacao-unidade", unidadeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_unidades")
        .select("nome, cidade, slug")
        .eq("id", unidadeId)
        .maybeSingle();
      if (error) throw error;
      return data as Identificacao | null;
    },
  });

  useEffect(() => {
    if (identificacao.data) {
      setNome(identificacao.data.nome);
      setCidade(identificacao.data.cidade);
    }
  }, [identificacao.data]);

  const salvar = useMutation({
    mutationFn: () => salvarIdentificacao({ data: { nome, cidade } }),
    onSuccess: () => {
      toast.success("Identificação da unidade atualizada.");
      queryClient.invalidateQueries({ queryKey: ["identificacao-unidade", unidadeId] });
      queryClient.invalidateQueries({ queryKey: ["atendente"] });
    },
    onError: (error: Error) => toast.error(error.message || "Não foi possível salvar."),
  });

  if (identificacao.isLoading) {
    return <p className="text-sm text-muted-foreground">Carregando…</p>;
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1.5">
        <Label>Nome da unidade</Label>
        <Input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Lavoura Boa Vista"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Cidade</Label>
        <Input value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Boa Vista" />
      </div>
      <div className="space-y-1.5">
        <Label>Slug (usado na URL pública do pedido)</Label>
        <Input value={identificacao.data?.slug ?? ""} disabled readOnly />
        <p className="text-xs text-muted-foreground">
          /{identificacao.data?.slug}/pedido — não é editável aqui: mudar quebraria links já
          compartilhados com clientes.
        </p>
      </div>
      <Button
        onClick={() => salvar.mutate()}
        disabled={salvar.isPending || nome.trim().length < 2 || cidade.trim().length < 2}
      >
        {salvar.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        Salvar
      </Button>
    </section>
  );
}

const LIMITE_MB: Record<"imagem" | "video", number> = { imagem: 10, video: 50 };

/**
 * Upload direto do navegador pro Supabase Storage (bucket
 * `midia-propaganda`, público) — não passa o arquivo pelo servidor do app
 * (Cloudflare Worker), só a URL final é salva via salvarMidiaPropaganda.
 * Vídeo grande por um createServerFn não é viável nesse deploy.
 */
function SecaoMidiaPropaganda({ unidadeId }: { unidadeId: string }) {
  const queryClient = useQueryClient();
  const buscarMidia = useServerFn(obterMidiaPropaganda);
  const salvarMidia = useServerFn(salvarMidiaPropaganda);
  const removerMidiaFn = useServerFn(removerMidiaPropaganda);

  const [enviando, setEnviando] = useState(false);

  const midiaQuery = useQuery({
    queryKey: ["midia-propaganda"],
    queryFn: () => buscarMidia(),
  });

  async function enviarArquivo(file: File) {
    const tipo: "imagem" | "video" = file.type.startsWith("video/") ? "video" : "imagem";
    const limiteMb = LIMITE_MB[tipo];
    if (file.size > limiteMb * 1024 * 1024) {
      toast.error(
        `Arquivo muito grande (máx. ${limiteMb} MB para ${tipo === "video" ? "vídeo" : "imagem"}).`,
      );
      return;
    }
    setEnviando(true);
    try {
      const extensao = file.name.split(".").pop() ?? (tipo === "video" ? "mp4" : "jpg");
      const caminho = `${unidadeId}/${Date.now()}.${extensao}`;
      const { error: erroUpload } = await supabase.storage
        .from("midia-propaganda")
        .upload(caminho, file, file.type ? { contentType: file.type } : {});
      if (erroUpload) throw erroUpload;
      const {
        data: { publicUrl },
      } = supabase.storage.from("midia-propaganda").getPublicUrl(caminho);
      await salvarMidia({ data: { url: publicUrl, tipo } });
      toast.success("Mídia de propaganda atualizada.");
      queryClient.invalidateQueries({ queryKey: ["midia-propaganda"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar o arquivo.");
    } finally {
      setEnviando(false);
    }
  }

  const remover = useMutation({
    mutationFn: () => removerMidiaFn(),
    onSuccess: () => {
      toast.success("Mídia removida.");
      queryClient.invalidateQueries({ queryKey: ["midia-propaganda"] });
    },
    onError: (error: Error) => toast.error(error.message || "Não foi possível remover."),
  });

  const midia = midiaQuery.data;

  return (
    <section className="space-y-4 card-elevated border border-border/60 p-4">
      <div>
        <h2 className="text-lg font-medium">Mídia de propaganda</h2>
        <p className="text-sm text-muted-foreground">
          Imagem ou vídeo mostrado ao lado do texto na página inicial pública (imagem até{" "}
          {LIMITE_MB.imagem} MB, vídeo até {LIMITE_MB.video} MB).
        </p>
      </div>

      {midiaQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : midia?.midia_propaganda_url ? (
        <div className="space-y-2">
          {midia.midia_propaganda_tipo === "video" ? (
            <video
              src={midia.midia_propaganda_url}
              controls
              className="max-h-64 w-full rounded-lg bg-black"
            />
          ) : (
            <img
              src={midia.midia_propaganda_url}
              alt="Mídia de propaganda atual"
              className="max-h-64 w-full rounded-lg object-cover"
            />
          )}
          <Button variant="outline" onClick={() => remover.mutate()} disabled={remover.isPending}>
            {remover.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            Remover mídia
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhuma mídia configurada ainda.</p>
      )}

      <div className="space-y-1.5">
        <Label>{midia?.midia_propaganda_url ? "Trocar arquivo" : "Enviar arquivo"}</Label>
        <Input
          type="file"
          accept="image/*,video/*"
          disabled={enviando}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) enviarArquivo(file);
          }}
        />
        {enviando ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" /> Enviando…
          </p>
        ) : null}
      </div>
    </section>
  );
}

function horariosPadrao(): HorarioDiaUnidade[] {
  return Array.from({ length: 7 }, (_, dia_semana) => ({
    dia_semana,
    ativo: dia_semana !== 0,
    hora_abertura: "13:00",
    hora_fechamento: "19:00",
  }));
}

function SecaoHorarios() {
  const queryClient = useQueryClient();
  const buscarHorarios = useServerFn(obterHorariosUnidade);
  const salvarHorarios = useServerFn(salvarHorariosUnidade);

  const [horarios, setHorarios] = useState<HorarioDiaUnidade[]>(horariosPadrao());

  const horariosQuery = useQuery({
    queryKey: ["horarios-unidade"],
    queryFn: () => buscarHorarios(),
  });

  useEffect(() => {
    if (!horariosQuery.data) return;
    // O Postgres devolve colunas `time` como "HH:MM:SS"; normaliza para
    // "HH:MM" — formato que o <input type="time"> usa e que o schema de
    // validação do servidor espera de volta ao salvar.
    const porDia = new Map(
      horariosQuery.data.map((h) => [
        h.dia_semana,
        {
          ...h,
          hora_abertura: h.hora_abertura.slice(0, 5),
          hora_fechamento: h.hora_fechamento.slice(0, 5),
        },
      ]),
    );
    setHorarios(horariosPadrao().map((padrao) => porDia.get(padrao.dia_semana) ?? padrao));
  }, [horariosQuery.data]);

  const salvar = useMutation({
    mutationFn: () => salvarHorarios({ data: { horarios } }),
    onSuccess: () => {
      toast.success("Horário de funcionamento atualizado.");
      queryClient.invalidateQueries({ queryKey: ["horarios-unidade"] });
    },
    onError: (error: Error) => toast.error(error.message || "Não foi possível salvar os horários."),
  });

  function atualizarDia(dia: number, patch: Partial<HorarioDiaUnidade>) {
    setHorarios((atual) => atual.map((h) => (h.dia_semana === dia ? { ...h, ...patch } : h)));
  }

  const algumInvalido = horarios.some((h) => h.ativo && h.hora_abertura >= h.hora_fechamento);

  return (
    <section className="space-y-4 card-elevated border border-border/60 p-4">
      <div>
        <h2 className="text-lg font-medium">Horário de funcionamento</h2>
        <p className="text-sm text-muted-foreground">
          Defina o horário de atendimento de cada dia da semana. Fora desses horários, o cliente é
          convidado a agendar o pedido para o próximo horário disponível.
        </p>
      </div>
      {horariosQuery.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : (
        <div className="space-y-3">
          {horarios.map((h) => (
            <div key={h.dia_semana} className="flex flex-wrap items-center gap-3">
              <div className="flex w-40 items-center gap-2">
                <Switch
                  checked={h.ativo}
                  onCheckedChange={(v) => atualizarDia(h.dia_semana, { ativo: v })}
                />
                <span className="text-sm">{DIA_SEMANA_LABEL[h.dia_semana]}</span>
              </div>
              {h.ativo ? (
                <div className="flex items-center gap-1.5">
                  <Input
                    type="time"
                    value={h.hora_abertura}
                    onChange={(e) => atualizarDia(h.dia_semana, { hora_abertura: e.target.value })}
                    className="h-9 w-28"
                  />
                  <span className="text-sm text-muted-foreground">até</span>
                  <Input
                    type="time"
                    value={h.hora_fechamento}
                    onChange={(e) =>
                      atualizarDia(h.dia_semana, { hora_fechamento: e.target.value })
                    }
                    className="h-9 w-28"
                  />
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">Fechado</span>
              )}
            </div>
          ))}
        </div>
      )}
      {algumInvalido ? (
        <p className="text-xs text-destructive">
          Em algum dia ativo o horário de abertura não é antes do de fechamento.
        </p>
      ) : null}
      <Button onClick={() => salvar.mutate()} disabled={salvar.isPending || algumInvalido}>
        {salvar.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        Salvar horários
      </Button>
    </section>
  );
}
