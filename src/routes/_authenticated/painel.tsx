import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarClock,
  Copy,
  Eye,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  Settings,
  Store,
  Truck,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { garantirVinculoAtendente } from "@/lib/atendentes.functions";
import { isValidCpf, maskCpf } from "@/lib/cpf";
import {
  criarPedidoBalcao,
  criarPedidoManual,
  notificarMudancaStatus,
} from "@/lib/pedidos.functions";
import { useOrderAlertSound } from "@/hooks/use-order-alert-sound";
import {
  FLUXO_STATUS,
  FORMA_PAGAMENTO_LABEL,
  STATUS_LABEL,
  TIPO_SERVICO_LABEL,
  chaveDiaBoaVista,
  colunasParaTipo,
  enderecoResumido,
  estaAtrasado,
  formatarDataHora,
  formatarMoeda,
  horarioLocalParaIso,
  isoParaHorarioLocal,
  maskTelefone,
  montarMensagemDelivery,
  statusAplicavel,
  tempoRelativo,
  whatsappLink,
  type FormaPagamento,
  type PedidoStatus,
  type TipoServico,
} from "@/lib/lavoura";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Bubbles, DrumRing, MaskWords } from "@/components/motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({
    meta: [
      { title: "Painel de pedidos — Lavoura" },
      {
        name: "description",
        content:
          "Kanban de pedidos de busca e entrega da unidade, com filtros e atualização em tempo real.",
      },
      { property: "og:title", content: "Painel de pedidos — Lavoura" },
      { property: "og:description", content: "Gestão da fila de delivery da unidade Lavoura." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PainelPage,
});

type Pedido = {
  forma_pagamento?: string | null;
  id: string;
  nome_completo: string;
  telefone: string;
  rua: string | null;
  numero: string | null;
  bairro: string | null;
  complemento: string | null;
  referencia: string | null;
  mesmo_endereco_entrega: boolean | null;
  rua_entrega: string | null;
  numero_entrega: string | null;
  bairro_entrega: string | null;
  complemento_entrega: string | null;
  referencia_entrega: string | null;
  quantidade_cestos: number;
  tipo_servico: TipoServico;
  observacoes: string | null;
  status: PedidoStatus;
  motivo_cancelamento: string | null;
  cancelamento_teste: boolean;
  motoboy_nome: string | null;
  data_pedido: string;
  data_prevista_retorno: string | null;
  horario_coleta: string | null;
  pedido_fora_do_horario: boolean;
  visualizado_em: string | null;
  distancia_km: number | null;
  desconto_descricao: string | null;
  valor_lavagem: number | null;
  valor_secagem: number | null;
  valor_atendente: number | null;
  valor_delivery: number | null;
  valor_desconto: number | null;
  valor_total: number | null;
  origem: string;
};

// "Cancelado" não é mais uma coluna do Kanban — pedidos cancelados ficam
// visíveis em Clientes > Cancelamentos (nome, telefone, motivo, quando).
// O board só mostra o fluxo ativo.
const COLUNAS: PedidoStatus[] = FLUXO_STATUS;

type MotivoCategoria = "teste" | "desistencia" | "erro";
const MOTIVO_CATEGORIA_LABEL: Record<MotivoCategoria, string> = {
  teste: "Teste",
  desistencia: "Desistência",
  erro: "Erro",
};

// Campos do pedido que a admin pode corrigir depois de criado (ex.: cliente
// ligou pedindo pra mudar o horário). Não inclui valores/preço — alterar
// cestos ou endereço aqui não recalcula o valor cobrado.
type CamposEditaveisPedido = {
  nome_completo: string;
  telefone: string;
  rua: string;
  numero: string;
  bairro: string;
  complemento: string | null;
  referencia: string | null;
  rua_entrega: string | null;
  numero_entrega: string | null;
  bairro_entrega: string | null;
  complemento_entrega: string | null;
  referencia_entrega: string | null;
  quantidade_cestos: number;
  tipo_servico: TipoServico;
  observacoes: string | null;
  horario_coleta: string | null;
};

function PainelPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const notificarStatus = useServerFn(notificarMudancaStatus);
  const criarManual = useServerFn(criarPedidoManual);
  const criarBalcao = useServerFn(criarPedidoBalcao);

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<PedidoStatus | "">("");
  const [filtroTipo, setFiltroTipo] = useState<TipoServico | "">("");
  const [filtroData, setFiltroData] = useState("");
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [editando, setEditando] = useState<Pedido | null>(null);
  const [criandoManual, setCriandoManual] = useState(false);
  const [criandoBalcao, setCriandoBalcao] = useState(false);
  const [cancelando, setCancelando] = useState<Pedido | null>(null);
  const [motivoCategoria, setMotivoCategoria] = useState<MotivoCategoria | null>(null);
  const [motivoDetalhe, setMotivoDetalhe] = useState("");

  const [periodo, setPeriodo] = useState<"30" | "90" | "all">("30");

  const atendente = useQuery({
    queryKey: ["atendente"],
    queryFn: async () => {
      await garantirVinculoAtendente();
      const { data: at, error } = await supabase
        .from("atendentes")
        .select("id, nome, unidade_id, role")
        .maybeSingle();
      if (error) throw error;
      if (!at) return null;

      const { data: unidade } = await supabase
        .from("unidades_publico")
        .select("nome, cidade, prazo_padrao_horas")
        .eq("id", at.unidade_id)
        .maybeSingle();

      return { ...at, unidades: unidade ?? null };
    },
  });

  const pedidos = useQuery({
    queryKey: ["pedidos", periodo],
    queryFn: async () => {
      let query = supabase
        .from("pedidos_delivery")
        .select("*")
        .order("data_pedido", { ascending: false });
      if (periodo !== "all") {
        const dias = periodo === "30" ? 30 : 90;
        const corte = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
        query = query.gte("data_pedido", corte);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as Pedido[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("painel-pedidos")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos_delivery" }, () => {
        queryClient.invalidateQueries({ queryKey: ["pedidos"] });
        queryClient.invalidateQueries({ queryKey: ["historico"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Pedidos ainda não aceitos nem recusados: tudo que chega entra como
  // "recebido" e só sai desse status quando a atendente avança (aceita) ou
  // cancela (recusa). Pedidos feitos com a unidade fechada
  // (pedido_fora_do_horario, ver pedidos.functions.ts) ficam de fora dessa
  // fila mesmo estando em "recebido": foram agendados automaticamente pro
  // próximo horário livre e não exigem aceite manual nem tocam o alerta
  // sonoro — a atendente ainda pode encontrá-los e avançá-los normalmente
  // pela coluna "Pedido recebido", só não é cobrada a agir imediatamente.
  // "Marcar como visualizado" (visualizado_em) também tira o pedido dessa
  // fila/alarme sem precisar avançar o status — só reconhece que alguém já
  // viu.
  const pedidosRecebidos = useMemo(
    () =>
      (pedidos.data ?? []).filter(
        (p) => p.status === "recebido" && !p.pedido_fora_do_horario && !p.visualizado_em,
      ),
    [pedidos.data],
  );
  const idsRecebidos = useMemo(() => pedidosRecebidos.map((p) => p.id), [pedidosRecebidos]);
  const alerta = useOrderAlertSound(pedidosRecebidos.length, idsRecebidos);

  // Toast avisando cada pedido novo assim que ele chega (uma vez por id) —
  // o som já chama atenção pro fato de "tem algo pendente", o toast conta
  // o quê.
  const vistosRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (vistosRef.current === null) {
      vistosRef.current = new Set(idsRecebidos);
      return;
    }
    for (const p of pedidosRecebidos) {
      if (!vistosRef.current.has(p.id)) {
        toast.info(`Novo pedido de ${p.nome_completo}`, {
          description: `${TIPO_SERVICO_LABEL[p.tipo_servico]} · ${p.quantidade_cestos} ${p.quantidade_cestos === 1 ? "cesto" : "cestos"}`,
        });
      }
    }
    vistosRef.current = new Set(idsRecebidos);
  }, [pedidosRecebidos, idsRecebidos]);

  // Título da aba pisca enquanto o alerta está tocando, pra chamar atenção
  // mesmo se a atendente estiver com o painel em outra aba do navegador.
  useEffect(() => {
    if (typeof document === "undefined" || !alerta.isRinging) return;
    const original = document.title;
    let visivel = false;
    const id = setInterval(() => {
      document.title = visivel ? original : "🔔 Novo pedido! — Lavoura";
      visivel = !visivel;
    }, 1000);
    return () => {
      clearInterval(id);
      document.title = original;
    };
  }, [alerta.isRinging]);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const digitos = termo.replace(/\D/g, "");
    return (pedidos.data ?? []).filter((p) => {
      if (filtroStatus && p.status !== filtroStatus) return false;
      if (filtroTipo && p.tipo_servico !== filtroTipo) return false;
      if (filtroData && !p.data_pedido.startsWith(filtroData)) return false;
      if (termo) {
        const porNome = p.nome_completo.toLowerCase().includes(termo);
        const porTelefone = digitos.length >= 3 && p.telefone.includes(digitos);
        if (!porNome && !porTelefone) return false;
      }
      return true;
    });
  }, [pedidos.data, busca, filtroStatus, filtroTipo, filtroData]);

  const detalhe = (pedidos.data ?? []).find((p) => p.id === detalheId) ?? null;

  const historico = useQuery({
    queryKey: ["historico", detalheId],
    enabled: !!detalheId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedido_status_historico")
        .select("id, status, observacao, timestamp")
        .eq("pedido_id", detalheId!)
        .order("timestamp", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function mudarStatus(
    pedido: Pedido,
    novo: PedidoStatus,
    motivoCancelamento?: string,
    cancelamentoTeste?: boolean,
  ) {
    const patch: Record<string, unknown> = { status: novo };
    if (novo === "cancelado") {
      patch["motivo_cancelamento"] = motivoCancelamento ?? null;
      patch["cancelamento_teste"] = cancelamentoTeste ?? false;
    }
    if (novo === "entregue") patch["data_entrega_efetiva"] = new Date().toISOString();
    const { error } = await supabase
      .from("pedidos_delivery")
      .update(patch as never)
      .eq("id", pedido.id);
    if (error) {
      toast.error("Não foi possível atualizar o pedido.");
      return;
    }
    toast.success(`Pedido movido para “${STATUS_LABEL[novo]}”.`);
    queryClient.invalidateQueries({ queryKey: ["pedidos"] });
    queryClient.invalidateQueries({ queryKey: ["historico", pedido.id] });

    if (novo === "pronto" || novo === "entregue") {
      notificarStatus({ data: { pedidoId: pedido.id, status: novo } }).catch(() => {
        // Falha na notificação não deve incomodar a atendente; o resultado
        // já fica registrado em notificacoes_pedido para auditoria depois.
      });
    }
  }

  async function salvarMotoboy(pedido: Pedido, nome: string) {
    const { error } = await supabase
      .from("pedidos_delivery")
      .update({ motoboy_nome: nome || null } as never)
      .eq("id", pedido.id);
    if (error) {
      toast.error("Não foi possível salvar o motoboy.");
      return;
    }
    toast.success("Motoboy atualizado.");
    queryClient.invalidateQueries({ queryKey: ["pedidos"] });
  }

  /** Para o alarme sonoro desse pedido pra todo mundo (sincroniza via Realtime) sem mudar o status. */
  async function marcarVisualizado(pedido: Pedido) {
    const { error } = await supabase
      .from("pedidos_delivery")
      .update({ visualizado_em: new Date().toISOString() } as never)
      .eq("id", pedido.id);
    if (error) toast.error("Não foi possível marcar como visualizado.");
  }

  /**
   * Edição direta de informações do pedido pela admin (correção de
   * horário, endereço, cestos etc. — ex.: cliente ligou pra ajustar algo).
   * Se o horário de coleta mudar, desloca a previsão de retorno pela mesma
   * duração do ciclo original, em vez de recalcular do zero (evitaria
   * geocodificar de novo só pra isso) — mantém a previsão coerente sem
   * precisar de outro cálculo completo.
   */
  async function salvarEdicaoPedido(pedido: Pedido, campos: CamposEditaveisPedido) {
    const patch: Record<string, unknown> = { ...campos };
    if (
      campos.horario_coleta &&
      pedido.horario_coleta &&
      campos.horario_coleta !== pedido.horario_coleta
    ) {
      if (pedido.data_prevista_retorno) {
        const duracaoMs =
          new Date(pedido.data_prevista_retorno).getTime() -
          new Date(pedido.horario_coleta).getTime();
        patch["data_prevista_retorno"] = new Date(
          new Date(campos.horario_coleta).getTime() + duracaoMs,
        ).toISOString();
      }
    }
    const { error } = await supabase
      .from("pedidos_delivery")
      .update(patch as never)
      .eq("id", pedido.id);
    if (error) {
      toast.error("Não foi possível salvar as alterações.");
      return;
    }
    toast.success("Pedido atualizado.");
    queryClient.invalidateQueries({ queryKey: ["pedidos"] });
    setEditando(null);
  }

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const unidade = atendente.data?.unidades as
    { nome: string; cidade: string; prazo_padrao_horas: number } | null | undefined;

  return (
    <div className="min-h-screen bg-background">
      <header className="grain hero-bg sticky top-0 z-20 overflow-hidden px-4 py-4 text-primary-foreground shadow-[0_10px_30px_rgb(26_36_32/0.25)]">
        <div aria-hidden className="hero-pattern absolute inset-0" />
        <div
          aria-hidden
          className="pulse-soft pointer-events-none absolute -top-24 left-1/3 h-56 w-56 rounded-full bg-lavoura-terracotta/20 blur-[90px]"
        />
        <DrumRing className="absolute -top-44 -right-24 z-[1] h-80 w-80 opacity-50" />
        <Bubbles quantidade={6} />
        <div className="relative z-10 grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {atendente.data?.role === "admin" ? (
                <SidebarTrigger className="-ml-1.5 rounded-xl text-primary-foreground hover:bg-white/10 hover:text-primary-foreground" />
              ) : null}
              <img
                src="/lavoura-logo-branco.svg"
                alt="Lavoura Lavanderia Autosserviço"
                className="enter-up h-6 w-auto"
              />
            </div>
            <h1 className="ttl mt-2 truncate text-xl leading-tight sm:text-3xl">
              <MaskWords
                key={unidade ? unidade.nome : "painel"}
                texto={unidade ? `${unidade.nome} · ${unidade.cidade}` : "Painel de pedidos"}
                atraso={0.1}
              />
            </h1>
          </div>
          <div
            className="enter-up -ml-2 flex flex-wrap items-center gap-1 sm:ml-0 sm:justify-end"
            style={{ animationDelay: "0.15s" }}
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCriandoBalcao(true)}
              className="rounded-xl text-primary-foreground/85 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-primary-foreground"
            >
              <Store className="size-4" /> Balcão
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCriandoManual(true)}
              className="rounded-xl text-primary-foreground/85 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-primary-foreground"
            >
              <Plus className="size-4" /> Pedido manual
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="rounded-xl text-primary-foreground/85 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-primary-foreground"
            >
              <Link to="/estoque">
                <Package className="size-4" /> Estoque
              </Link>
            </Button>
            {atendente.data?.role === "admin" ? (
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="rounded-xl text-primary-foreground/85 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-primary-foreground"
              >
                <Link to="/admin-precos">
                  <Settings className="size-4" /> Preços
                </Link>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={sair}
              className="rounded-xl text-primary-foreground/85 transition-all hover:-translate-y-0.5 hover:bg-white/10 hover:text-primary-foreground"
            >
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        </div>
      </header>

      {alerta.isRinging ? (
        <div className="enter-up shine flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-destructive to-lavoura-terracotta px-4 py-2.5 text-sm text-destructive-foreground shadow-[0_6px_20px_rgba(239,68,68,0.35)]">
          <span className="flex items-center gap-2 font-medium">
            <BellRing className="wiggle size-4" style={{ animationDuration: "1.2s" }} />
            {pedidosRecebidos.length === 1
              ? "1 pedido novo aguardando aceite"
              : `${pedidosRecebidos.length} pedidos novos aguardando aceite`}
            {alerta.audioBloqueado ? " · clique em qualquer lugar da página pra ativar o som" : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={alerta.silenciar}
            className="h-7 text-destructive-foreground hover:bg-destructive-foreground/10"
          >
            <VolumeX className="size-4" /> Silenciar
          </Button>
        </div>
      ) : null}

      {!atendente.isLoading && !atendente.data ? (
        <div className="enter-up mx-auto mt-8 max-w-lg rounded-2xl border border-dashed border-lavoura-terracotta/30 bg-lavoura-terracotta/5 p-5 text-sm text-muted-foreground">
          Seu usuário ainda não está vinculado a nenhuma unidade. Peça ao responsável da rede para
          fazer o vínculo para você ver a fila de pedidos.
        </div>
      ) : null}

      <div
        className="enter-up relative z-10 mx-3 -mt-1 space-y-3 rounded-b-2xl border border-t-0 border-border/60 bg-card/90 px-4 py-4 shadow-card backdrop-blur-xl sm:mx-4"
        style={{ animationDelay: "0.1s" }}
      >
        <div className="relative">
          <Search className="absolute top-3 left-3.5 size-4 text-lavoura-terracotta" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou telefone"
            className="h-11 pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value as "30" | "90" | "all")}
            className="h-9 cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
            title="Período de pedidos carregados"
          >
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="all">Todo o histórico</option>
          </select>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as PedidoStatus | "")}
            className="h-9 cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
          >
            <option value="">Todos os status</option>
            {COLUNAS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as TipoServico | "")}
            className="h-9 cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
          >
            <option value="">Todos os serviços</option>
            {(["busca", "entrega", "busca_e_entrega", "balcao"] as TipoServico[]).map((t) => (
              <option key={t} value={t}>
                {TIPO_SERVICO_LABEL[t]}
              </option>
            ))}
          </select>
          <Input
            type="date"
            value={filtroData}
            onChange={(e) => setFiltroData(e.target.value)}
            className="h-9 w-40"
          />
          {busca || filtroStatus || filtroTipo || filtroData ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setBusca("");
                setFiltroStatus("");
                setFiltroTipo("");
                setFiltroData("");
              }}
            >
              <X className="size-4" /> Limpar
            </Button>
          ) : null}
        </div>
      </div>

      <div className="scrollbar-thin flex items-start gap-4 overflow-x-auto p-4 pt-6">
        {COLUNAS.map((coluna, indiceColuna) => {
          const cards = lista.filter((p) => p.status === coluna);

          // Coluna vazia fica minimizada (só um carimbo vertical) pra
          // caber mais fluxo na tela — expande sozinha assim que algum
          // pedido cair nela (é só cards.length virar > 0).
          if (cards.length === 0) {
            return (
              <section
                key={coluna}
                title={STATUS_LABEL[coluna]}
                className="enter-up flex w-11 shrink-0 flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 py-3 text-muted-foreground transition-colors hover:border-lavoura-terracotta/40"
                style={{ animationDelay: `${0.15 + indiceColuna * 0.05}s` }}
              >
                <Badge variant="secondary" className="bg-card">
                  0
                </Badge>
                <span className="[writing-mode:vertical-rl] rotate-180 text-xs whitespace-nowrap">
                  {STATUS_LABEL[coluna]}
                </span>
              </section>
            );
          }

          return (
            <section
              key={coluna}
              className="enter-up w-[290px] shrink-0 rounded-2xl bg-secondary/50 p-2.5"
              style={{ animationDelay: `${0.15 + indiceColuna * 0.06}s` }}
            >
              <div className="mb-3 flex items-center justify-between px-1.5 pt-1">
                <h2 className="flex items-center gap-2 text-base font-black uppercase tracking-wide">
                  <span
                    className={`size-2.5 rounded-full ${
                      coluna === "cancelado"
                        ? "bg-muted-foreground"
                        : coluna === "entregue"
                          ? "bg-emerald-500"
                          : coluna === "recebido"
                            ? "pulse-soft bg-lavoura-terracotta"
                            : "bg-lavoura-gold"
                    }`}
                  />
                  {STATUS_LABEL[coluna]}
                </h2>
                <span
                  key={cards.length}
                  className="enter-scale grid h-6 min-w-6 place-items-center rounded-full bg-lavoura-forest px-2 text-xs font-semibold text-lavoura-cream"
                >
                  {cards.length}
                </span>
              </div>
              <div className="space-y-3">
                {cards.map((p, i) => (
                  <Card
                    key={p.id}
                    atraso={Math.min(i, 8) * 0.05}
                    pedido={p}
                    onAbrir={() => setDetalheId(p.id)}
                    onAvancar={(novo) => mudarStatus(p, novo)}
                    onVisualizar={() => marcarVisualizado(p)}
                    onCancelar={() => {
                      setCancelando(p);
                      setMotivoCategoria(null);
                      setMotivoDetalhe("");
                    }}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <Dialog open={!!detalhe} onOpenChange={(open) => !open && setDetalheId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {detalhe ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-3xl">
                  {detalhe.nome_completo}
                  {detalhe.origem === "manual" ? (
                    <Badge variant="outline" className="text-xs font-normal">
                      Manual
                    </Badge>
                  ) : null}
                </DialogTitle>
                <DialogDescription>
                  {TIPO_SERVICO_LABEL[detalhe.tipo_servico]} · {detalhe.quantidade_cestos}{" "}
                  {detalhe.quantidade_cestos === 1 ? "cesto" : "cestos"}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 text-sm">
                <a
                  href={whatsappLink(detalhe.telefone)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-lavoura rounded-full px-4 py-2"
                >
                  <MessageCircle className="size-4" /> {maskTelefone(detalhe.telefone)}
                </a>

                {detalhe.tipo_servico === "balcao" ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    Atendimento de balcão — cliente trouxe a roupa pessoalmente e vai buscar depois.
                    Sem endereço, sem motoboy.
                  </p>
                ) : (
                  <div className="grid gap-3">
                    <Endereco
                      titulo={
                        detalhe.tipo_servico === "entrega"
                          ? "Endereço de entrega"
                          : "Endereço de coleta"
                      }
                      rua={detalhe.rua ?? ""}
                      numero={detalhe.numero ?? ""}
                      bairro={detalhe.bairro ?? ""}
                      complemento={detalhe.complemento}
                      referencia={detalhe.referencia}
                    />
                    {detalhe.tipo_servico === "busca_e_entrega" &&
                    detalhe.mesmo_endereco_entrega === false ? (
                      <Endereco
                        titulo="Endereço de entrega (diferente)"
                        destaque
                        rua={detalhe.rua_entrega ?? ""}
                        numero={detalhe.numero_entrega ?? ""}
                        bairro={detalhe.bairro_entrega ?? ""}
                        complemento={detalhe.complemento_entrega}
                        referencia={detalhe.referencia_entrega}
                      />
                    ) : detalhe.tipo_servico === "busca_e_entrega" ? (
                      <p className="text-xs text-muted-foreground">
                        Entrega no mesmo endereço da coleta.
                      </p>
                    ) : null}
                  </div>
                )}

                {detalhe.forma_pagamento ? (
                  <div>
                    <p className="font-medium">Pagamento</p>
                    <p className="text-muted-foreground">
                      {FORMA_PAGAMENTO_LABEL[detalhe.forma_pagamento as FormaPagamento] ??
                        detalhe.forma_pagamento}
                    </p>
                  </div>
                ) : null}

                {detalhe.observacoes ? (
                  <div>
                    <p className="font-medium">Observações</p>
                    <p className="text-muted-foreground">{detalhe.observacoes}</p>
                  </div>
                ) : null}

                {detalhe.valor_total !== null ? (
                  <div className="space-y-1 rounded-lg border p-3 text-xs">
                    <p className="mb-1.5 font-medium text-sm">Como o valor foi calculado</p>
                    {detalhe.tipo_servico === "balcao" ? (
                      <p className="mb-1 text-muted-foreground">
                        Lavagem, secagem e cestos são pagos no totem de pagamento da loja — o valor
                        aqui é só o serviço da atendente.
                      </p>
                    ) : null}
                    {detalhe.tipo_servico !== "balcao" && detalhe.valor_lavagem !== null ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Lavagem ({detalhe.quantidade_cestos}{" "}
                          {detalhe.quantidade_cestos === 1 ? "cesto" : "cestos"})
                        </span>
                        <span>{formatarMoeda(detalhe.valor_lavagem)}</span>
                      </div>
                    ) : null}
                    {detalhe.tipo_servico !== "balcao" && detalhe.valor_secagem !== null ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Secagem ({detalhe.quantidade_cestos}{" "}
                          {detalhe.quantidade_cestos === 1 ? "cesto" : "cestos"})
                        </span>
                        <span>{formatarMoeda(detalhe.valor_secagem)}</span>
                      </div>
                    ) : null}
                    {detalhe.valor_atendente !== null ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Serviço da atendente</span>
                        <span>{formatarMoeda(detalhe.valor_atendente)}</span>
                      </div>
                    ) : null}
                    {detalhe.valor_delivery !== null ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Delivery
                          {detalhe.distancia_km !== null
                            ? ` (${detalhe.distancia_km.toFixed(1)} km)`
                            : ""}
                        </span>
                        <span>{formatarMoeda(detalhe.valor_delivery)}</span>
                      </div>
                    ) : null}
                    {detalhe.valor_desconto ? (
                      <div className="flex justify-between text-accent">
                        <span>{detalhe.desconto_descricao ?? "Desconto"}</span>
                        <span>-{formatarMoeda(detalhe.valor_desconto)}</span>
                      </div>
                    ) : null}
                    <div className="mt-1 flex justify-between border-t pt-1 font-medium text-sm">
                      <span>Total</span>
                      <span>{formatarMoeda(detalhe.valor_total)}</span>
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-1 rounded-lg bg-secondary p-3 text-xs">
                  <span>Pedido feito em {formatarDataHora(detalhe.data_pedido)}</span>
                  {detalhe.horario_coleta ? (
                    <span>Horário de coleta: {formatarDataHora(detalhe.horario_coleta)}</span>
                  ) : null}
                  {detalhe.data_prevista_retorno ? (
                    <span>
                      Previsão de retorno: {formatarDataHora(detalhe.data_prevista_retorno)}
                    </span>
                  ) : null}
                  {detalhe.pedido_fora_do_horario ? (
                    <span className="text-accent">
                      Pedido feito fora do horário de atendimento — agendado automaticamente, não
                      precisou de aceite imediato.
                    </span>
                  ) : null}
                  {detalhe.motivo_cancelamento ? (
                    <span className="text-destructive">
                      Cancelado: {detalhe.motivo_cancelamento}
                    </span>
                  ) : null}
                </div>

                {detalhe.tipo_servico !== "balcao" ? (
                  <MotoboyForm pedido={detalhe} onSalvar={salvarMotoboy} />
                ) : null}

                {atendente.data?.role === "admin" ? (
                  <Button variant="outline" size="sm" onClick={() => setEditando(detalhe)}>
                    <Pencil className="size-3.5" /> Editar informações do pedido
                  </Button>
                ) : null}

                <div>
                  <p className="mb-2 font-medium">Histórico de status</p>
                  <ol className="space-y-2 border-l pl-4">
                    {(historico.data ?? []).map((h) => (
                      <li key={h.id} className="relative">
                        <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-accent" />
                        <p className="font-medium">{STATUS_LABEL[h.status as PedidoStatus]}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatarDataHora(h.timestamp)}
                          {h.observacao ? ` · ${h.observacao}` : ""}
                        </p>
                      </li>
                    ))}
                    {(historico.data ?? []).length === 0 ? (
                      <li className="text-xs text-muted-foreground">Sem registros ainda.</li>
                    ) : null}
                  </ol>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelando} onOpenChange={(open) => !open && setCancelando(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Cancelar pedido</DialogTitle>
            <DialogDescription>
              Escolha o motivo. Fica registrado no histórico do pedido.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {(["teste", "desistencia", "erro"] as MotivoCategoria[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMotivoCategoria(cat)}
                className={`rounded-lg border p-2 text-sm font-medium transition ${
                  motivoCategoria === cat
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "bg-card hover:bg-secondary"
                }`}
              >
                {MOTIVO_CATEGORIA_LABEL[cat]}
              </button>
            ))}
          </div>
          {motivoCategoria === "teste" ? (
            <p className="text-xs text-muted-foreground">
              Pedidos de teste não entram na taxa de desistência do Dashboard.
            </p>
          ) : null}
          <Textarea
            value={motivoDetalhe}
            onChange={(e) => setMotivoDetalhe(e.target.value)}
            rows={2}
            placeholder="Detalhe opcional…"
          />
          <Button
            disabled={!motivoCategoria}
            onClick={async () => {
              if (!cancelando || !motivoCategoria) return;
              const motivoFinal = motivoDetalhe.trim()
                ? `${MOTIVO_CATEGORIA_LABEL[motivoCategoria]}: ${motivoDetalhe.trim()}`
                : MOTIVO_CATEGORIA_LABEL[motivoCategoria];
              await mudarStatus(cancelando, "cancelado", motivoFinal, motivoCategoria === "teste");
              setCancelando(null);
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Confirmar cancelamento
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {editando ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">Editar pedido</DialogTitle>
                <DialogDescription>
                  Corrige informações do pedido de {editando.nome_completo} — não recalcula o valor
                  cobrado.
                </DialogDescription>
              </DialogHeader>
              <EditarPedidoForm pedido={editando} onSalvar={salvarEdicaoPedido} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={criandoManual} onOpenChange={setCriandoManual}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl">Pedido manual</DialogTitle>
            <DialogDescription>
              Para pedidos feitos por fora do link (telefone, presencial etc.) — fica marcado como
              “Manual” pra você ter controle separado desses pedidos.
            </DialogDescription>
          </DialogHeader>
          <NovoPedidoManualForm
            onCriar={async (dados) => {
              try {
                await criarManual({ data: dados });
                toast.success("Pedido manual registrado.");
                queryClient.invalidateQueries({ queryKey: ["pedidos"] });
                setCriandoManual(false);
              } catch (err) {
                toast.error(
                  err instanceof Error ? err.message : "Não foi possível registrar o pedido.",
                );
              }
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={criandoBalcao} onOpenChange={setCriandoBalcao}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl">Atendimento de balcão</DialogTitle>
            <DialogDescription>
              Cliente trouxe a roupa pessoalmente e vai buscar depois — sem endereço, sem motoboy.
            </DialogDescription>
          </DialogHeader>
          <NovoPedidoBalcaoForm
            onCriar={async (dados) => {
              try {
                await criarBalcao({ data: dados });
                toast.success("Pedido de balcão registrado.");
                queryClient.invalidateQueries({ queryKey: ["pedidos"] });
                setCriandoBalcao(false);
              } catch (err) {
                toast.error(
                  err instanceof Error ? err.message : "Não foi possível registrar o pedido.",
                );
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Endereco({
  titulo,
  rua,
  numero,
  bairro,
  complemento,
  referencia,
  destaque,
}: {
  titulo: string;
  rua: string;
  numero: string;
  bairro: string;
  complemento: string | null;
  referencia: string | null;
  destaque?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        destaque ? "border-lavoura-terracotta/50 bg-lavoura-terracotta/5" : "bg-card"
      }`}
    >
      <p className="font-medium">{titulo}</p>
      <p className="text-muted-foreground">
        {rua}, {numero} — {bairro}
      </p>
      {complemento ? <p className="text-xs text-muted-foreground">Compl.: {complemento}</p> : null}
      {referencia ? <p className="text-xs text-muted-foreground">Ref.: {referencia}</p> : null}
    </div>
  );
}

function MotoboyForm({
  pedido,
  onSalvar,
}: {
  pedido: Pedido;
  onSalvar: (p: Pedido, nome: string) => Promise<void>;
}) {
  const [nome, setNome] = useState(pedido.motoboy_nome ?? "");
  useEffect(() => {
    setNome(pedido.motoboy_nome ?? "");
  }, [pedido.id, pedido.motoboy_nome]);

  return (
    <div className="space-y-1.5">
      <Label>Motoboy responsável</Label>
      <div className="flex gap-2">
        <Input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome do motoboy"
        />
        <Button variant="outline" onClick={() => onSalvar(pedido, nome.trim())}>
          Salvar
        </Button>
      </div>
    </div>
  );
}

function EditarPedidoForm({
  pedido,
  onSalvar,
}: {
  pedido: Pedido;
  onSalvar: (p: Pedido, campos: CamposEditaveisPedido) => Promise<void>;
}) {
  const [nome, setNome] = useState(pedido.nome_completo);
  const [telefone, setTelefone] = useState(pedido.telefone);
  const [rua, setRua] = useState(pedido.rua ?? "");
  const [numero, setNumero] = useState(pedido.numero ?? "");
  const [bairro, setBairro] = useState(pedido.bairro ?? "");
  const [complemento, setComplemento] = useState(pedido.complemento ?? "");
  const [referencia, setReferencia] = useState(pedido.referencia ?? "");
  const [ruaEntrega, setRuaEntrega] = useState(pedido.rua_entrega ?? "");
  const [numeroEntrega, setNumeroEntrega] = useState(pedido.numero_entrega ?? "");
  const [bairroEntrega, setBairroEntrega] = useState(pedido.bairro_entrega ?? "");
  const [cestos, setCestos] = useState(pedido.quantidade_cestos);
  const [tipoServico, setTipoServico] = useState<TipoServico>(pedido.tipo_servico);
  const [observacoes, setObservacoes] = useState(pedido.observacoes ?? "");
  const [horarioLocal, setHorarioLocal] = useState(
    pedido.horario_coleta ? isoParaHorarioLocal(pedido.horario_coleta) : "",
  );
  const [salvando, setSalvando] = useState(false);

  const mostrarEntrega = tipoServico === "busca_e_entrega";

  async function salvar() {
    setSalvando(true);
    await onSalvar(pedido, {
      nome_completo: nome.trim(),
      telefone: telefone.trim(),
      rua: rua.trim(),
      numero: numero.trim(),
      bairro: bairro.trim(),
      complemento: complemento.trim() || null,
      referencia: referencia.trim() || null,
      rua_entrega: mostrarEntrega ? ruaEntrega.trim() || null : null,
      numero_entrega: mostrarEntrega ? numeroEntrega.trim() || null : null,
      bairro_entrega: mostrarEntrega ? bairroEntrega.trim() || null : null,
      complemento_entrega: pedido.complemento_entrega,
      referencia_entrega: pedido.referencia_entrega,
      quantidade_cestos: cestos,
      tipo_servico: tipoServico,
      observacoes: observacoes.trim() || null,
      horario_coleta: horarioLocal ? horarioLocalParaIso(horarioLocal) : null,
    });
    setSalvando(false);
  }

  return (
    <div className="space-y-3 text-sm">
      <p className="rounded-lg bg-secondary p-2 text-xs text-muted-foreground">
        Alterar cestos ou endereço aqui não recalcula o valor cobrado automaticamente.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Nome</Label>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Telefone</Label>
          <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Rua</Label>
        <Input value={rua} onChange={(e) => setRua(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Número</Label>
          <Input value={numero} onChange={(e) => setNumero(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Bairro</Label>
          <Input value={bairro} onChange={(e) => setBairro(e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Complemento</Label>
          <Input value={complemento} onChange={(e) => setComplemento(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Referência</Label>
          <Input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Tipo de serviço</Label>
        <select
          value={tipoServico}
          onChange={(e) => setTipoServico(e.target.value as TipoServico)}
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          {(["busca", "entrega", "busca_e_entrega", "balcao"] as TipoServico[]).map((t) => (
            <option key={t} value={t}>
              {TIPO_SERVICO_LABEL[t]}
            </option>
          ))}
        </select>
      </div>

      {mostrarEntrega ? (
        <div className="space-y-2 rounded-lg border border-dashed p-3">
          <p className="text-xs font-medium text-muted-foreground">
            Endereço de entrega (se diferente da coleta)
          </p>
          <div className="space-y-1">
            <Label>Rua</Label>
            <Input value={ruaEntrega} onChange={(e) => setRuaEntrega(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Número</Label>
              <Input value={numeroEntrega} onChange={(e) => setNumeroEntrega(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Bairro</Label>
              <Input value={bairroEntrega} onChange={(e) => setBairroEntrega(e.target.value)} />
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Cestos</Label>
          <Input
            type="number"
            min={1}
            max={50}
            value={cestos}
            onChange={(e) => setCestos(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          />
        </div>
        <div className="space-y-1">
          <Label>Horário de coleta</Label>
          <Input
            type="datetime-local"
            value={horarioLocal}
            onChange={(e) => setHorarioLocal(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Observações</Label>
        <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
      </div>

      <Button
        onClick={salvar}
        disabled={salvando}
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {salvando ? <Loader2 className="size-4 animate-spin" /> : null}
        Salvar alterações
      </Button>
    </div>
  );
}

type DadosPedidoManual = {
  cpf?: string | undefined;
  nome_completo?: string | undefined;
  telefone?: string | undefined;
  rua: string | null;
  numero: string | null;
  bairro: string | null;
  complemento: string | null;
  referencia: string | null;
  quantidade_cestos: number;
  tipo_servico: TipoServico;
  observacoes: string | null;
  mesmo_endereco_entrega: boolean | null;
  rua_entrega: string | null;
  numero_entrega: string | null;
  bairro_entrega: string | null;
  horario_coleta: string | null;
  item_id: string | null;
  item_quantidade: number | null;
  forma_pagamento: FormaPagamento | null;
};

type ItemEstoque = { id: string; nome: string; unidade_medida: string };

/**
 * Item extra vendido junto com o serviço (ex.: uma bebida da geladeira) —
 * opcional, some da contagem do dia automaticamente (ver
 * descontarItemDoEstoque em estoque.functions.ts). Só lista itens de
 * "geladeira" porque é o cenário descrito na especificação; itens de
 * limpeza não são vendidos ao cliente.
 */
function SeletorItemExtra({
  itemId,
  onItemIdChange,
  itemQtd,
  onItemQtdChange,
}: {
  itemId: string;
  onItemIdChange: (v: string) => void;
  itemQtd: number;
  onItemQtdChange: (v: number) => void;
}) {
  const itens = useQuery({
    queryKey: ["itens-geladeira-venda"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itens")
        .select("id, nome, unidade_medida")
        .eq("categoria", "geladeira")
        .eq("ativo", true)
        .order("nome");
      if (error) throw error;
      return (data ?? []) as ItemEstoque[];
    },
  });

  if ((itens.data ?? []).length === 0) return null;

  return (
    <div className="space-y-1">
      <Label>Item extra vendido junto (opcional)</Label>
      <div className="flex gap-2">
        <select
          value={itemId}
          onChange={(e) => onItemIdChange(e.target.value)}
          className="h-9 flex-1 rounded-md border bg-background px-2 text-sm"
        >
          <option value="">Nenhum</option>
          {(itens.data ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.nome}
            </option>
          ))}
        </select>
        {itemId ? (
          <Input
            type="number"
            min={1}
            max={50}
            value={itemQtd}
            onChange={(e) => onItemQtdChange(Math.max(1, Number(e.target.value) || 1))}
            className="w-16"
          />
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">Desconta automaticamente do estoque de hoje.</p>
    </div>
  );
}

/**
 * CPF é opcional no painel: em branco, o pedido é lançado só com nome e
 * telefone. Preenchido, tem que ser um CPF válido.
 */
function validarCliente(cpf: string, nome: string, telefone: string): boolean {
  if (cpf.trim()) {
    if (!isValidCpf(cpf)) {
      toast.error("CPF inválido. Confira ou deixe em branco para lançar só com o nome.");
      return false;
    }
    return true;
  }
  if (nome.trim().length < 3 || telefone.replace(/\D/g, "").length < 10) {
    toast.error("Sem CPF: informe nome completo e telefone do cliente.");
    return false;
  }
  return true;
}

function NovoPedidoManualForm({
  onCriar,
}: {
  onCriar: (dados: DadosPedidoManual) => Promise<void>;
}) {
  const [cpf, setCpf] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [rua, setRua] = useState("");
  const [numero, setNumero] = useState("");
  const [bairro, setBairro] = useState("");
  const [complemento, setComplemento] = useState("");
  const [referencia, setReferencia] = useState("");
  const [cestos, setCestos] = useState(1);
  const [tipoServico, setTipoServico] = useState<TipoServico>("busca_e_entrega");
  const [mesmoEndereco, setMesmoEndereco] = useState(true);
  const [ruaEntrega, setRuaEntrega] = useState("");
  const [numeroEntrega, setNumeroEntrega] = useState("");
  const [bairroEntrega, setBairroEntrega] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [horarioLocal, setHorarioLocal] = useState("");
  const [itemId, setItemId] = useState("");
  const [itemQtd, setItemQtd] = useState(1);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("dinheiro");
  const [enviando, setEnviando] = useState(false);

  const ehBalcao = tipoServico === "balcao";
  const mostrarEntrega = tipoServico === "busca_e_entrega";
  const precisaEnderecoEntrega = mostrarEntrega && !mesmoEndereco;

  async function enviar() {
    if (!validarCliente(cpf, nome, telefone)) return;
    if (!ehBalcao && (!rua.trim() || !numero.trim() || !bairro.trim() || !horarioLocal)) {
      toast.error("Preencha endereço e horário de coleta.");
      return;
    }
    setEnviando(true);
    try {
      await onCriar({
        cpf: cpf.trim() || undefined,
        nome_completo: nome.trim() || undefined,
        telefone: telefone.trim() || undefined,
        rua: ehBalcao ? null : rua.trim(),
        numero: ehBalcao ? null : numero.trim(),
        bairro: ehBalcao ? null : bairro.trim(),
        complemento: ehBalcao ? null : complemento.trim() || null,
        referencia: ehBalcao ? null : referencia.trim() || null,
        quantidade_cestos: cestos,
        tipo_servico: tipoServico,
        observacoes: observacoes.trim() || null,
        mesmo_endereco_entrega: mostrarEntrega ? mesmoEndereco : null,
        rua_entrega: precisaEnderecoEntrega ? ruaEntrega.trim() || null : null,
        numero_entrega: precisaEnderecoEntrega ? numeroEntrega.trim() || null : null,
        bairro_entrega: precisaEnderecoEntrega ? bairroEntrega.trim() || null : null,
        horario_coleta: ehBalcao ? null : horarioLocalParaIso(horarioLocal),
        item_id: itemId || null,
        item_quantidade: itemId ? itemQtd : null,
        forma_pagamento: ehBalcao ? formaPagamento : null,
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="space-y-1">
        <Label>CPF do cliente (opcional)</Label>
        <Input
          value={cpf}
          onChange={(e) => setCpf(maskCpf(e.target.value))}
          placeholder="000.000.000-00"
        />
        <p className="text-xs text-muted-foreground">
          Se o CPF já for de um cliente cadastrado, nome e telefone abaixo são ignorados — usa os
          dados já salvos. Cliente não informou o CPF? Deixe em branco e preencha nome e telefone.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Nome (cliente novo ou sem CPF)</Label>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Telefone (cliente novo ou sem CPF)</Label>
          <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Tipo de serviço</Label>
        <select
          value={tipoServico}
          onChange={(e) => setTipoServico(e.target.value as TipoServico)}
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          {(["busca", "entrega", "busca_e_entrega", "balcao"] as TipoServico[]).map((t) => (
            <option key={t} value={t}>
              {TIPO_SERVICO_LABEL[t]}
            </option>
          ))}
        </select>
        {ehBalcao ? (
          <p className="text-xs text-muted-foreground">
            Sem endereço, sem motoboy — só cobra o serviço da atendente. Lavagem, secagem e cestos
            são pagos no totem de pagamento da loja.
          </p>
        ) : null}
      </div>

      {!ehBalcao ? (
        <>
          <div className="space-y-1">
            <Label>Rua</Label>
            <Input value={rua} onChange={(e) => setRua(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Número</Label>
              <Input value={numero} onChange={(e) => setNumero(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Bairro</Label>
              <Input value={bairro} onChange={(e) => setBairro(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Complemento</Label>
              <Input value={complemento} onChange={(e) => setComplemento(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Referência</Label>
              <Input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
            </div>
          </div>
        </>
      ) : null}

      {mostrarEntrega ? (
        <div className="space-y-2">
          <Label>O endereço de entrega é o mesmo da coleta?</Label>
          <div className="flex gap-2">
            {[
              { label: "Sim", valor: true },
              { label: "Não", valor: false },
            ].map((op) => (
              <button
                key={op.label}
                type="button"
                onClick={() => setMesmoEndereco(op.valor)}
                className={`flex-1 rounded-lg border p-2 text-sm transition ${
                  mesmoEndereco === op.valor
                    ? "border-lavoura-terracotta bg-lavoura-terracotta/10 font-medium"
                    : "bg-card hover:bg-secondary"
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {precisaEnderecoEntrega ? (
        <div className="space-y-2 rounded-lg border border-dashed p-3">
          <p className="text-xs font-medium text-muted-foreground">Endereço de entrega</p>
          <div className="space-y-1">
            <Label>Rua</Label>
            <Input value={ruaEntrega} onChange={(e) => setRuaEntrega(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>Número</Label>
              <Input value={numeroEntrega} onChange={(e) => setNumeroEntrega(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Bairro</Label>
              <Input value={bairroEntrega} onChange={(e) => setBairroEntrega(e.target.value)} />
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Cestos</Label>
          <Input
            type="number"
            min={1}
            max={50}
            value={cestos}
            onChange={(e) => setCestos(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          />
        </div>
        {!ehBalcao ? (
          <div className="space-y-1">
            <Label>Horário de coleta</Label>
            <Input
              type="datetime-local"
              value={horarioLocal}
              onChange={(e) => setHorarioLocal(e.target.value)}
            />
          </div>
        ) : null}
      </div>

      <SeletorItemExtra
        itemId={itemId}
        onItemIdChange={setItemId}
        itemQtd={itemQtd}
        onItemQtdChange={setItemQtd}
      />

      {ehBalcao ? (
        <div className="space-y-1">
          <Label>Forma de pagamento</Label>
          <select
            value={formaPagamento}
            onChange={(e) => setFormaPagamento(e.target.value as FormaPagamento)}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            {(Object.keys(FORMA_PAGAMENTO_LABEL) as FormaPagamento[]).map((f) => (
              <option key={f} value={f}>
                {FORMA_PAGAMENTO_LABEL[f]}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="space-y-1">
        <Label>Observações</Label>
        <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
      </div>

      <Button
        onClick={enviar}
        disabled={enviando}
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {enviando ? <Loader2 className="size-4 animate-spin" /> : null}
        Registrar pedido
      </Button>
    </div>
  );
}

type DadosPedidoBalcao = {
  cpf?: string | undefined;
  nome_completo?: string | undefined;
  telefone?: string | undefined;
  quantidade_cestos: number;
  observacoes: string | null;
  item_id: string | null;
  item_quantidade: number | null;
  forma_pagamento: FormaPagamento | null;
};

function NovoPedidoBalcaoForm({
  onCriar,
}: {
  onCriar: (dados: DadosPedidoBalcao) => Promise<void>;
}) {
  const [cpf, setCpf] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cestos, setCestos] = useState(1);
  const [observacoes, setObservacoes] = useState("");
  const [itemId, setItemId] = useState("");
  const [itemQtd, setItemQtd] = useState(1);
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("dinheiro");
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    if (!validarCliente(cpf, nome, telefone)) return;
    setEnviando(true);
    try {
      await onCriar({
        cpf: cpf.trim() || undefined,
        nome_completo: nome.trim() || undefined,
        telefone: telefone.trim() || undefined,
        quantidade_cestos: cestos,
        observacoes: observacoes.trim() || null,
        item_id: itemId || null,
        item_quantidade: itemId ? itemQtd : null,
        forma_pagamento: formaPagamento,
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="space-y-1">
        <Label>CPF do cliente (opcional)</Label>
        <Input
          value={cpf}
          onChange={(e) => setCpf(maskCpf(e.target.value))}
          placeholder="000.000.000-00"
        />
        <p className="text-xs text-muted-foreground">
          Se o CPF já for de um cliente cadastrado, nome e telefone abaixo são ignorados — usa os
          dados já salvos. Cliente não informou o CPF? Deixe em branco e preencha nome e telefone.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Nome (cliente novo ou sem CPF)</Label>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>Telefone (cliente novo ou sem CPF)</Label>
          <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Cestos</Label>
        <Input
          type="number"
          min={1}
          max={50}
          value={cestos}
          onChange={(e) => setCestos(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
        />
      </div>

      <SeletorItemExtra
        itemId={itemId}
        onItemIdChange={setItemId}
        itemQtd={itemQtd}
        onItemQtdChange={setItemQtd}
      />

      <div className="space-y-1">
        <Label>Forma de pagamento</Label>
        <select
          value={formaPagamento}
          onChange={(e) => setFormaPagamento(e.target.value as FormaPagamento)}
          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
        >
          {(Object.keys(FORMA_PAGAMENTO_LABEL) as FormaPagamento[]).map((f) => (
            <option key={f} value={f}>
              {FORMA_PAGAMENTO_LABEL[f]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <Label>Observações</Label>
        <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
      </div>

      <Button
        onClick={enviar}
        disabled={enviando}
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {enviando ? <Loader2 className="size-4 animate-spin" /> : null}
        Registrar pedido de balcão
      </Button>
    </div>
  );
}

async function copiarMensagemDelivery(pedido: Pedido) {
  const mensagem = montarMensagemDelivery(pedido);
  try {
    await navigator.clipboard.writeText(mensagem);
    toast.success("Mensagem de delivery copiada. Cole no WhatsApp do motoboy.");
  } catch {
    toast.error("Não foi possível copiar a mensagem. Copie manualmente.");
  }
}

function Card({
  pedido,
  atraso = 0,
  onAbrir,
  onAvancar,
  onVisualizar,
  onCancelar,
}: {
  pedido: Pedido;
  /** atraso da animação de entrada, em segundos */
  atraso?: number;
  onAbrir: () => void;
  onAvancar: (novo: PedidoStatus) => void;
  onVisualizar: () => void;
  onCancelar: () => void;
}) {
  const atrasado = estaAtrasado(pedido);
  const fluxo = colunasParaTipo(pedido.tipo_servico);
  const indice = fluxo.indexOf(pedido.status);
  const anterior = indice > 0 ? fluxo[indice - 1] : undefined;
  const proximo = indice >= 0 ? fluxo[indice + 1] : undefined;

  // Pendente de aceite: continua vermelho mesmo depois de "visualizado" —
  // visualizar só para o som, não conta como ter aceitado o pedido.
  const naoAceito = pedido.status === "recebido" && !pedido.pedido_fora_do_horario;
  const precisaAlarme = naoAceito && !pedido.visualizado_em;
  const destaqueVermelho = atrasado || naoAceito;
  const ehHoje =
    chaveDiaBoaVista(pedido.horario_coleta ?? pedido.data_pedido) ===
    chaveDiaBoaVista(new Date().toISOString());
  const destaqueVerde = !destaqueVermelho && ehHoje;

  return (
    <article
      className={`card-in group relative overflow-hidden rounded-2xl border bg-card p-3.5 transition-all duration-300 hover:-translate-y-1 ${
        destaqueVermelho
          ? "glow-ring-red border-red-300"
          : destaqueVerde
            ? "border-emerald-300 shadow-[0_0_0_1px_rgba(34,197,94,0.35),0_0_18px_3px_rgba(34,197,94,0.25)]"
            : "border-border/60 shadow-card hover:shadow-[var(--shadow-elevated-lg)]"
      }`}
      style={{ animationDelay: `${atraso}s` }}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-1 ${
          destaqueVermelho
            ? "bg-red-500"
            : destaqueVerde
              ? "bg-emerald-500"
              : "bg-lavoura-terracotta/0 transition-colors duration-300 group-hover:bg-lavoura-terracotta"
        }`}
      />
      <button onClick={onAbrir} className="w-full text-left">
        <div className="flex items-start justify-between gap-2">
          <p className="flex items-center gap-1.5 font-extrabold transition-colors group-hover:text-lavoura-terracotta">
            {pedido.nome_completo}
            {pedido.origem === "manual" ? (
              <Badge variant="outline" className="text-[10px] font-normal">
                Manual
              </Badge>
            ) : null}
          </p>
          <Badge
            variant={pedido.tipo_servico === "busca_e_entrega" ? "default" : "secondary"}
            className="shrink-0"
          >
            {pedido.tipo_servico === "balcao" ? (
              <Store className="size-3" />
            ) : pedido.tipo_servico === "entrega" ? (
              <PackageCheck className="size-3" />
            ) : (
              <Truck className="size-3" />
            )}
            {TIPO_SERVICO_LABEL[pedido.tipo_servico]}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{enderecoResumido(pedido)}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {pedido.quantidade_cestos} {pedido.quantidade_cestos === 1 ? "cesto" : "cestos"} ·{" "}
          {tempoRelativo(pedido.data_pedido)}
        </p>
        {pedido.horario_coleta ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Coleta: {formatarDataHora(pedido.horario_coleta)}
          </p>
        ) : null}
        {pedido.pedido_fora_do_horario ? (
          <p className="mt-2 flex items-center gap-1 text-xs font-medium text-accent">
            <CalendarClock className="size-3" /> Agendado fora do horário — não exige aceite
            imediato
          </p>
        ) : null}
        {atrasado ? (
          <p className="mt-2 flex items-center gap-1 text-xs font-medium text-destructive">
            <AlertTriangle className="size-3" /> Atrasado
          </p>
        ) : null}
      </button>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={whatsappLink(pedido.telefone)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium transition-all duration-300 hover:-translate-y-0.5 hover:bg-lavoura-forest hover:text-lavoura-cream"
        >
          <MessageCircle className="size-3" /> WhatsApp
        </a>
        {pedido.tipo_servico !== "balcao" ? (
          <button
            type="button"
            onClick={() => copiarMensagemDelivery(pedido)}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium transition-all duration-300 hover:-translate-y-0.5 hover:bg-lavoura-forest hover:text-lavoura-cream"
          >
            <Copy className="size-3" /> Copiar mensagem de delivery
          </button>
        ) : null}
        {precisaAlarme ? (
          <button
            type="button"
            onClick={onVisualizar}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium transition-all duration-300 hover:-translate-y-0.5 hover:bg-lavoura-forest hover:text-lavoura-cream"
          >
            <Eye className="size-3" /> Marcar como visualizado
          </button>
        ) : null}
        {anterior ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onAvancar(anterior)}
            className="h-7 text-xs"
          >
            <ArrowLeft className="size-3" /> {STATUS_LABEL[anterior]}
          </Button>
        ) : null}
        {proximo && statusAplicavel(proximo, pedido.tipo_servico) ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAvancar(proximo)}
            className="h-7 text-xs"
          >
            {STATUS_LABEL[proximo]} <ArrowRight className="size-3" />
          </Button>
        ) : null}
        {pedido.status !== "cancelado" && pedido.status !== "entregue" ? (
          <button
            onClick={onCancelar}
            className="link-underline text-xs text-muted-foreground transition hover:text-destructive"
          >
            Cancelar
          </button>
        ) : null}
      </div>
    </article>
  );
}
