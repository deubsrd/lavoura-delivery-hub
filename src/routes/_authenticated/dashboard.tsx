import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, TrendingDown, TrendingUp, Truck } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { supabase } from "@/integrations/supabase/client";
import { useAtendenteAdmin } from "@/hooks/use-atendente-admin";
import { AcessoRestrito } from "@/components/acesso-restrito";
import { PaginaHeader } from "@/components/pagina-header";
import { Bubbles, Contador, Reveal } from "@/components/motion";
import {
  FORMA_PAGAMENTO_LABEL,
  TIPO_SERVICO_LABEL,
  formatarMoeda,
  type FormaPagamento,
  type TipoServico,
} from "@/lib/lavoura";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — Lavoura" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const atendente = useAtendenteAdmin();

  if (atendente.isLoading) {
    return <main className="p-8 text-center text-sm text-muted-foreground">Carregando…</main>;
  }
  if (!atendente.souAdmin) return <AcessoRestrito />;

  return <SecaoDashboard />;
}

// ---------- Datas locais (fuso do navegador — mesma convenção já usada
// pelos filtros de data existentes no painel, não o fuso fixo da unidade
// usado no motor de cálculo de pedido). ----------

function inicioDoDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Segunda-feira (00:00) da semana de `d`. */
function inicioDaSemana(d: Date): Date {
  const diaSemana = (d.getDay() + 6) % 7; // 0 = segunda
  return new Date(inicioDoDia(d).getTime() - diaSemana * 86400000);
}

/** Mesmo dia-do-mês de `d`, um mês antes — grudado no último dia se o mês anterior for mais curto. */
function mesmoDiaMesAnterior(d: Date): Date {
  const diasMesAnterior = new Date(d.getFullYear(), d.getMonth(), 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() - 1, Math.min(d.getDate(), diasMesAnterior));
}

function fimDoDiaAntes(d: Date): Date {
  return new Date(d.getTime() - 1);
}

/** Variação percentual atual vs anterior; `null` = sem base de comparação ("novo"). */
function variacaoPercentual(atual: number, anterior: number): number | null {
  if (anterior === 0) return atual === 0 ? 0 : null;
  return ((atual - anterior) / anterior) * 100;
}

type PedidoDashboard = {
  data_pedido: string;
  status: string;
  tipo_servico: TipoServico;
  valor_total: number | null;
  valor_delivery: number | null;
  distancia_km: number | null;
  cliente_id: string | null;
  cancelamento_teste: boolean;
  forma_pagamento: string | null;
};

/** Filtro de forma de pagamento: tudo, uma forma específica ou pedidos sem forma informada. */
type FiltroPagamento = "todas" | "nao_informado" | FormaPagamento;

function passaFiltroPagamento(forma: string | null, filtro: FiltroPagamento): boolean {
  if (filtro === "todas") return true;
  if (filtro === "nao_informado") return !forma;
  return forma === filtro;
}

type ClienteDashboard = { id: string; created_at: string };

const MESES_ABREV = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const CHART_CONFIG: ChartConfig = {
  vendas: { label: "Vendas", color: "var(--accent)" },
};

function SecaoDashboard() {
  // Fixado por montagem do componente (não precisa re-renderizar sozinho
  // se o admin deixar a aba aberta atravessando a meia-noite) — estável
  // entre renders, pra não invalidar os useMemo abaixo à toa.
  const hoje = useMemo(() => new Date(), []);
  const [filtroPagamento, setFiltroPagamento] = useState<FiltroPagamento>("todas");

  // Os 6 cards do topo são sempre "hoje/esta semana/este mês" de verdade —
  // não seguem a navegação do gráfico abaixo. Busca desde o início do mês
  // anterior, janela larga o bastante pra cobrir todas as comparações
  // "vs período anterior" (inclusive a de "este mês" contra o mês passado).
  const inicioJanelaStats = useMemo(
    () => new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1),
    [hoje],
  );

  const pedidosStats = useQuery({
    queryKey: ["dashboard-pedidos-stats", inicioJanelaStats.toISOString().slice(0, 10)],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos_delivery")
        .select(
          "data_pedido, status, tipo_servico, valor_total, valor_delivery, distancia_km, cliente_id, cancelamento_teste, forma_pagamento",
        )
        .gte("data_pedido", inicioJanelaStats.toISOString())
        .order("data_pedido", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PedidoDashboard[];
    },
  });

  const clientesStats = useQuery({
    queryKey: ["dashboard-clientes-stats", inicioJanelaStats.toISOString().slice(0, 10)],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, created_at")
        .gte("created_at", inicioJanelaStats.toISOString());
      if (error) throw error;
      return (data ?? []) as ClienteDashboard[];
    },
  });

  const metricas = useMemo(() => {
    // Pedidos de teste (cancelamento_teste, ver painel.tsx) não representam
    // negócio real — ficam de fora de toda métrica, não só da taxa de
    // cancelamento, senão inflariam "pedidos este mês"/"todos este mês" à
    // toa.
    const pedidos = (pedidosStats.data ?? []).filter(
      (p) => !p.cancelamento_teste && passaFiltroPagamento(p.forma_pagamento, filtroPagamento),
    );
    const clientes = clientesStats.data ?? [];
    const naoCancelados = pedidos.filter((p) => p.status !== "cancelado");

    function somaVendas(inicio: Date, fim: Date): number {
      return naoCancelados
        .filter((p) => p.data_pedido >= inicio.toISOString() && p.data_pedido <= fim.toISOString())
        .reduce((soma, p) => soma + (p.valor_total ?? 0), 0);
    }
    function contaPedidos(inicio: Date, fim: Date): number {
      return naoCancelados.filter(
        (p) => p.data_pedido >= inicio.toISOString() && p.data_pedido <= fim.toISOString(),
      ).length;
    }
    function clientesNovosNoPeriodo(inicio: Date, fim: Date): number {
      return clientes.filter(
        (c) => c.created_at >= inicio.toISOString() && c.created_at <= fim.toISOString(),
      ).length;
    }
    // "Recorrente" = cliente que já existia antes do início do período e
    // fez pelo menos 1 pedido dentro dele (voltou a comprar).
    function clientesRecorrentesNoPeriodo(inicio: Date, fim: Date): number {
      const idsAntigos = new Set(
        clientes.filter((c) => c.created_at < inicio.toISOString()).map((c) => c.id),
      );
      const idsCompraramNoPeriodo = new Set(
        naoCancelados
          .filter(
            (p) =>
              p.cliente_id &&
              p.data_pedido >= inicio.toISOString() &&
              p.data_pedido <= fim.toISOString() &&
              idsAntigos.has(p.cliente_id),
          )
          .map((p) => p.cliente_id as string),
      );
      return idsCompraramNoPeriodo.size;
    }

    const inicioHoje = inicioDoDia(hoje);
    const inicioOntem = new Date(inicioHoje.getTime() - 86400000);
    const fimOntem = fimDoDiaAntes(inicioHoje);
    const fimHoje = hoje;

    const inicioSemana = inicioDaSemana(hoje);
    const inicioSemanaAnterior = new Date(inicioSemana.getTime() - 7 * 86400000);
    // Compara o mesmo número de dias já decorridos na semana (justo: não
    // compara uma semana inteira passada com uma semana ainda pela metade).
    const fimSemanaAnteriorComparavel = new Date(
      inicioSemanaAnterior.getTime() + (hoje.getTime() - inicioSemana.getTime()),
    );

    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const inicioMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    const fimMesAnteriorComparavel = mesmoDiaMesAnterior(hoje);

    const vendasHoje = somaVendas(inicioHoje, fimHoje);
    const vendasOntem = somaVendas(inicioOntem, fimOntem);

    const vendasSemana = somaVendas(inicioSemana, fimHoje);
    const vendasSemanaAnterior = somaVendas(inicioSemanaAnterior, fimSemanaAnteriorComparavel);

    const vendasMes = somaVendas(inicioMes, fimHoje);
    const vendasMesAnterior = somaVendas(inicioMesAnterior, fimMesAnteriorComparavel);

    const pedidosMes = contaPedidos(inicioMes, fimHoje);
    const pedidosMesAnterior = contaPedidos(inicioMesAnterior, fimMesAnteriorComparavel);
    const ticketMedioMes = pedidosMes > 0 ? vendasMes / pedidosMes : 0;
    const ticketMedioMesAnterior =
      pedidosMesAnterior > 0 ? vendasMesAnterior / pedidosMesAnterior : 0;

    const clientesNovosMes = clientesNovosNoPeriodo(inicioMes, fimHoje);
    const clientesNovosMesAnterior = clientesNovosNoPeriodo(
      inicioMesAnterior,
      fimMesAnteriorComparavel,
    );

    const clientesRecorrentesMes = clientesRecorrentesNoPeriodo(inicioMes, fimHoje);
    const clientesRecorrentesMesAnterior = clientesRecorrentesNoPeriodo(
      inicioMesAnterior,
      fimMesAnteriorComparavel,
    );

    // Métricas complementares (não fazem parte do print de referência, mas
    // já existiam no dashboard antes e continuam úteis) — sempre "este mês".
    const pedidosEsteMes = naoCancelados.filter(
      (p) => p.data_pedido >= inicioMes.toISOString() && p.data_pedido <= fimHoje.toISOString(),
    );
    const kmEsteMes = pedidosEsteMes.reduce((soma, p) => soma + (p.distancia_km ?? 0), 0);
    const todosEsteMes = pedidos.filter(
      (p) => p.data_pedido >= inicioMes.toISOString() && p.data_pedido <= fimHoje.toISOString(),
    );
    const taxaCancelamentoEsteMes =
      todosEsteMes.length > 0
        ? ((todosEsteMes.length - pedidosEsteMes.length) / todosEsteMes.length) * 100
        : 0;
    const porTipoEsteMes: Record<TipoServico, number> = {
      busca: 0,
      entrega: 0,
      busca_e_entrega: 0,
      balcao: 0,
    };
    for (const p of pedidosEsteMes) porTipoEsteMes[p.tipo_servico] += 1;

    return {
      hoje: { valor: vendasHoje, variacao: variacaoPercentual(vendasHoje, vendasOntem) },
      semana: {
        valor: vendasSemana,
        variacao: variacaoPercentual(vendasSemana, vendasSemanaAnterior),
      },
      mes: { valor: vendasMes, variacao: variacaoPercentual(vendasMes, vendasMesAnterior) },
      ticketMedio: {
        valor: ticketMedioMes,
        variacao: variacaoPercentual(ticketMedioMes, ticketMedioMesAnterior),
      },
      clientesNovos: {
        valor: clientesNovosMes,
        variacao: variacaoPercentual(clientesNovosMes, clientesNovosMesAnterior),
      },
      clientesRecorrentes: {
        valor: clientesRecorrentesMes,
        variacao: variacaoPercentual(clientesRecorrentesMes, clientesRecorrentesMesAnterior),
      },
      kmEsteMes,
      taxaCancelamentoEsteMes,
      porTipoEsteMes,
    };
  }, [pedidosStats.data, clientesStats.data, hoje, filtroPagamento]);

  // Faturamento do mês corrente por forma de pagamento — sempre sem o filtro,
  // pra conferência do caixa (ex.: quanto entrou em dinheiro vivo).
  const vendasMesPorPagamento = useMemo(() => {
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString();
    const totais = new Map<string, number>();
    for (const p of pedidosStats.data ?? []) {
      if (p.cancelamento_teste || p.status === "cancelado" || p.data_pedido < inicioMes) continue;
      const chave = p.forma_pagamento ?? "nao_informado";
      totais.set(chave, (totais.get(chave) ?? 0) + (p.valor_total ?? 0));
    }
    return totais;
  }, [pedidosStats.data, hoje]);

  const carregandoStats = pedidosStats.isLoading || clientesStats.isLoading;

  return (
    <main className="mx-auto w-full max-w-[1800px] space-y-6 px-5 py-8 xl:px-10">
      <PaginaHeader
        titulo="Dashboard"
        descricao="Vendas, clientes e operação da unidade em tempo real."
      />

      <div
        className="enter-up flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-card/70 px-4 py-3 text-sm backdrop-blur"
        style={{ animationDelay: "0.2s" }}
      >
        <label htmlFor="filtro-pagamento" className="font-medium">
          Forma de pagamento
        </label>
        <select
          id="filtro-pagamento"
          value={filtroPagamento}
          onChange={(e) => setFiltroPagamento(e.target.value as FiltroPagamento)}
          className="h-9 cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
        >
          <option value="todas">Todas</option>
          {(Object.keys(FORMA_PAGAMENTO_LABEL) as FormaPagamento[]).map((f) => (
            <option key={f} value={f}>
              {FORMA_PAGAMENTO_LABEL[f]}
            </option>
          ))}
          <option value="nao_informado">Não informado</option>
        </select>
        <span className="text-xs text-muted-foreground">
          Vale para os cards e o gráfico de vendas.
        </span>
      </div>

      {carregandoStats ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="shine h-28 rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <StatTile
              rotulo="Hoje"
              numero={metricas.hoje.valor}
              formatar={formatarMoeda}
              destaque
              indice={0}
              variacao={metricas.hoje.variacao}
            />
            <StatTile
              rotulo="Esta semana"
              numero={metricas.semana.valor}
              formatar={formatarMoeda}
              indice={1}
              variacao={metricas.semana.variacao}
            />
            <StatTile
              rotulo="Este mês"
              numero={metricas.mes.valor}
              formatar={formatarMoeda}
              indice={2}
              variacao={metricas.mes.variacao}
            />
            <StatTile
              rotulo="Ticket médio"
              numero={metricas.ticketMedio.valor}
              formatar={formatarMoeda}
              indice={3}
              variacao={metricas.ticketMedio.variacao}
            />
            <StatTile
              rotulo="Clientes novos"
              numero={metricas.clientesNovos.valor}
              formatar={inteiro}
              indice={4}
              variacao={metricas.clientesNovos.variacao}
            />
            <StatTile
              rotulo="Clientes recorrentes"
              numero={metricas.clientesRecorrentes.valor}
              formatar={inteiro}
              indice={5}
              variacao={metricas.clientesRecorrentes.variacao}
            />
          </div>

          <SecaoTaxaDelivery filtroPagamento={filtroPagamento} hoje={hoje} />

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(Object.keys(FORMA_PAGAMENTO_LABEL) as FormaPagamento[]).map((f) => (
              <StatTileSimples
                key={f}
                rotulo={`${FORMA_PAGAMENTO_LABEL[f]} (mês)`}
                numero={vendasMesPorPagamento.get(f) ?? 0}
                formatar={formatarMoeda}
              />
            ))}
            <StatTileSimples
              rotulo="Não informado (mês)"
              numero={vendasMesPorPagamento.get("nao_informado") ?? 0}
              formatar={formatarMoeda}
            />
          </section>

          <SecaoGrafico filtroPagamento={filtroPagamento} />

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-5">
            <StatTileSimples
              rotulo="Km percorridos (mês)"
              numero={metricas.kmEsteMes}
              formatar={(n) => `${n.toFixed(1)} km`}
            />
            <StatTileSimples
              rotulo="Cancelamento (mês)"
              numero={metricas.taxaCancelamentoEsteMes}
              formatar={(n) => `${n.toFixed(1)}%`}
            />
            {(["busca", "entrega", "busca_e_entrega", "balcao"] as TipoServico[]).map((tipo) => (
              <StatTileSimples
                key={tipo}
                rotulo={TIPO_SERVICO_LABEL[tipo]}
                numero={metricas.porTipoEsteMes[tipo]}
                formatar={inteiro}
              />
            ))}
          </section>
        </>
      )}
    </main>
  );
}

function Variacao({ percentual }: { percentual: number | null }) {
  if (percentual === null) {
    return (
      <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
        novo
      </span>
    );
  }
  const positivo = percentual >= 0;
  const Icone = positivo ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        positivo ? "bg-emerald-500/10 text-emerald-600" : "bg-destructive/10 text-destructive"
      }`}
    >
      <Icone className="size-3" />
      {positivo ? "+" : ""}
      {percentual.toFixed(0)}%
    </span>
  );
}

type PeriodoTaxa = "hoje" | "ontem" | "semana" | "mes" | "mes_anterior" | "personalizado";

const PERIODOS_TAXA: { id: PeriodoTaxa; rotulo: string }[] = [
  { id: "hoje", rotulo: "Hoje" },
  { id: "ontem", rotulo: "Ontem" },
  { id: "semana", rotulo: "Esta semana" },
  { id: "mes", rotulo: "Este mês" },
  { id: "mes_anterior", rotulo: "Mês anterior" },
  { id: "personalizado", rotulo: "Personalizado" },
];

/** "2026-12-08" → Date local (início ou fim do dia). */
function dataLocal(iso: string, fimDoDia = false): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (fimDoDia) d.setHours(23, 59, 59, 999);
  return d;
}

function isoDia(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const diaCurto = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/**
 * Intervalo escolhido + intervalo anterior usado na comparação.
 * Hoje/semana/mês comparam com o mesmo trecho do período anterior (igual
 * aos cards de vendas); ontem, mês anterior e personalizado comparam com o
 * período imediatamente antes, de mesmo tamanho.
 */
function intervalosTaxa(
  periodo: PeriodoTaxa,
  hoje: Date,
  de: string,
  ate: string,
): { inicio: Date; fim: Date; inicioAnt: Date; fimAnt: Date; rotuloAnt: string } | null {
  const inicioHoje = inicioDoDia(hoje);
  const dia = 86400000;
  if (periodo === "hoje") {
    return {
      inicio: inicioHoje,
      fim: hoje,
      inicioAnt: new Date(inicioHoje.getTime() - dia),
      fimAnt: fimDoDiaAntes(inicioHoje),
      rotuloAnt: "vs ontem",
    };
  }
  if (periodo === "ontem") {
    const inicio = new Date(inicioHoje.getTime() - dia);
    return {
      inicio,
      fim: fimDoDiaAntes(inicioHoje),
      inicioAnt: new Date(inicio.getTime() - dia),
      fimAnt: fimDoDiaAntes(inicio),
      rotuloAnt: "vs anteontem",
    };
  }
  if (periodo === "semana") {
    const inicio = inicioDaSemana(hoje);
    const inicioAnt = new Date(inicio.getTime() - 7 * dia);
    return {
      inicio,
      fim: hoje,
      inicioAnt,
      fimAnt: new Date(inicioAnt.getTime() + (hoje.getTime() - inicio.getTime())),
      rotuloAnt: "vs mesmos dias da semana passada",
    };
  }
  if (periodo === "mes") {
    return {
      inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1),
      fim: hoje,
      inicioAnt: new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1),
      fimAnt: mesmoDiaMesAnterior(hoje),
      rotuloAnt: "vs mesmo trecho do mês passado",
    };
  }
  if (periodo === "mes_anterior") {
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const inicioAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1);
    return {
      inicio,
      fim: fimDoDiaAntes(inicioMes),
      inicioAnt,
      fimAnt: fimDoDiaAntes(inicio),
      rotuloAnt: "vs mês retrasado",
    };
  }
  const inicio = dataLocal(de);
  const fim = dataLocal(ate, true);
  if (!inicio || !fim || fim < inicio) return null;
  const duracao = fim.getTime() - inicio.getTime();
  const fimAnt = new Date(inicio.getTime() - 1);
  return {
    inicio,
    fim,
    inicioAnt: new Date(fimAnt.getTime() - duracao),
    fimAnt,
    rotuloAnt: "vs período anterior de mesmo tamanho",
  };
}

type PedidoTaxa = {
  data_pedido: string;
  status: string;
  valor_delivery: number | null;
  cancelamento_teste: boolean;
  forma_pagamento: string | null;
};

/** Bloco "Taxa de delivery arrecadada" com seletor de período. */
function SecaoTaxaDelivery({
  filtroPagamento,
  hoje,
}: {
  filtroPagamento: FiltroPagamento;
  hoje: Date;
}) {
  const [periodo, setPeriodo] = useState<PeriodoTaxa>("mes");
  const [de, setDe] = useState(() => isoDia(new Date(hoje.getFullYear(), hoje.getMonth(), 1)));
  const [ate, setAte] = useState(() => isoDia(hoje));

  const intervalo = useMemo(() => intervalosTaxa(periodo, hoje, de, ate), [periodo, hoje, de, ate]);

  const pedidos = useQuery({
    queryKey: [
      "dashboard-taxa-delivery",
      intervalo?.inicioAnt.toISOString() ?? "",
      intervalo?.fim.toISOString() ?? "",
    ],
    enabled: intervalo !== null,
    queryFn: async () => {
      if (!intervalo) return [];
      const { data, error } = await supabase
        .from("pedidos_delivery")
        .select("data_pedido, status, valor_delivery, cancelamento_teste, forma_pagamento")
        .gte("data_pedido", intervalo.inicioAnt.toISOString())
        .lte("data_pedido", intervalo.fim.toISOString());
      if (error) throw error;
      return (data ?? []) as PedidoTaxa[];
    },
  });

  const resumo = useMemo(() => {
    if (!intervalo) return null;
    const validos = (pedidos.data ?? []).filter(
      (p) =>
        !p.cancelamento_teste &&
        p.status !== "cancelado" &&
        passaFiltroPagamento(p.forma_pagamento, filtroPagamento),
    );
    const noIntervalo = (ini: Date, fim: Date) =>
      validos.filter(
        (p) => p.data_pedido >= ini.toISOString() && p.data_pedido <= fim.toISOString(),
      );
    const atuais = noIntervalo(intervalo.inicio, intervalo.fim);
    const anteriores = noIntervalo(intervalo.inicioAnt, intervalo.fimAnt);
    const total = atuais.reduce((s, p) => s + (p.valor_delivery ?? 0), 0);
    const totalAnt = anteriores.reduce((s, p) => s + (p.valor_delivery ?? 0), 0);
    const comTaxa = atuais.filter((p) => (p.valor_delivery ?? 0) > 0).length;
    const comTaxaAnt = anteriores.filter((p) => (p.valor_delivery ?? 0) > 0).length;
    const media = comTaxa > 0 ? total / comTaxa : 0;
    const mediaAnt = comTaxaAnt > 0 ? totalAnt / comTaxaAnt : 0;
    return {
      total: { valor: total, variacao: variacaoPercentual(total, totalAnt) },
      comTaxa: { valor: comTaxa, variacao: variacaoPercentual(comTaxa, comTaxaAnt) },
      media: { valor: media, variacao: variacaoPercentual(media, mediaAnt) },
    };
  }, [pedidos.data, intervalo, filtroPagamento]);

  const rotuloIntervalo = intervalo
    ? isoDia(intervalo.inicio) === isoDia(intervalo.fim)
      ? diaCurto(intervalo.inicio)
      : `${diaCurto(intervalo.inicio)} a ${diaCurto(intervalo.fim)}`
    : "";

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-black tracking-wide uppercase">
          <Truck className="size-5 text-lavoura-terracotta" />
          Taxa de delivery arrecadada
          {rotuloIntervalo ? (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold tracking-normal text-muted-foreground normal-case">
              {rotuloIntervalo}
            </span>
          ) : null}
        </h2>
        <div className="scrollbar-thin -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1">
          {PERIODOS_TAXA.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodo(p.id)}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all duration-300 ${
                periodo === p.id
                  ? "border-lavoura-terracotta bg-lavoura-terracotta text-white shadow-[0_3px_0_#b85f33]"
                  : "border-border bg-card text-muted-foreground hover:-translate-y-0.5 hover:border-lavoura-terracotta/50 hover:text-foreground"
              }`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      </div>

      {periodo === "personalizado" ? (
        <div className="enter-up flex flex-wrap items-end gap-3 rounded-2xl border border-border/60 bg-card/70 px-4 py-3 text-sm">
          <label className="space-y-1">
            <span className="block text-xs">De</span>
            <input
              type="date"
              value={de}
              max={ate}
              onChange={(e) => setDe(e.target.value)}
              className="h-9 rounded-xl border-[1.5px] border-input bg-card px-3 text-sm focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-xs">Até</span>
            <input
              type="date"
              value={ate}
              min={de}
              max={isoDia(hoje)}
              onChange={(e) => setAte(e.target.value)}
              className="h-9 rounded-xl border-[1.5px] border-input bg-card px-3 text-sm focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
            />
          </label>
          {!intervalo ? (
            <p className="pb-2 text-xs text-destructive">
              A data final precisa ser depois da inicial.
            </p>
          ) : null}
        </div>
      ) : null}

      {pedidos.isError ? (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Não foi possível carregar a taxa de delivery desse período.
        </p>
      ) : pedidos.isLoading || !resumo ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="shine h-28 rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : (
        <div key={`${periodo}-${de}-${ate}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatTile
            rotulo="Total arrecadado"
            numero={resumo.total.valor}
            formatar={formatarMoeda}
            variacao={resumo.total.variacao}
            rodape={intervalo?.rotuloAnt}
            destaque
            indice={0}
          />
          <StatTile
            rotulo="Pedidos com taxa"
            numero={resumo.comTaxa.valor}
            formatar={inteiro}
            variacao={resumo.comTaxa.variacao}
            rodape={intervalo?.rotuloAnt}
            indice={1}
          />
          <StatTile
            rotulo="Taxa média por pedido"
            numero={resumo.media.valor}
            formatar={formatarMoeda}
            variacao={resumo.media.variacao}
            rodape={intervalo?.rotuloAnt}
            indice={2}
          />
        </div>
      )}
    </section>
  );
}

const inteiro = (n: number) => String(Math.round(n));

function StatTile({
  rotulo,
  numero,
  formatar,
  variacao,
  destaque = false,
  indice = 0,
  rodape,
}: {
  rotulo: string;
  numero: number;
  formatar: (n: number) => string;
  variacao: number | null;
  destaque?: boolean;
  indice?: number;
  /** texto da comparação (padrão: "vs período anterior") */
  rodape?: string | undefined;
}) {
  return (
    <Reveal atraso={indice * 0.06} className="h-full">
      <div
        className={`group relative h-full overflow-hidden rounded-2xl p-4 transition-all duration-500 hover:-translate-y-1 ${
          destaque
            ? "grain hero-bg text-primary-foreground shadow-[0_16px_40px_rgb(26_36_32/0.35)]"
            : "card-elevated border border-border/60 hover:shadow-[var(--shadow-elevated-lg)]"
        }`}
      >
        {destaque ? (
          <>
            <div
              aria-hidden
              className="pulse-soft absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-lavoura-terracotta/30 blur-2xl"
            />
            <Bubbles quantidade={5} />
          </>
        ) : null}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <p
            className={`text-sm ${destaque ? "text-primary-foreground/75" : "text-muted-foreground"}`}
          >
            {rotulo}
          </p>
          <Variacao percentual={variacao} />
        </div>
        <p
          className={`relative z-10 mt-2 text-2xl font-black tracking-tight xl:text-[1.7rem] ${
            destaque ? "" : "transition-colors group-hover:text-lavoura-terracotta"
          }`}
        >
          <Contador valor={numero} formatar={formatar} />
        </p>
        <p
          className={`relative z-10 mt-0.5 text-xs ${destaque ? "text-primary-foreground/60" : "text-muted-foreground"}`}
        >
          {rodape ?? "vs período anterior"}
        </p>
      </div>
    </Reveal>
  );
}

function StatTileSimples({
  rotulo,
  numero,
  formatar,
}: {
  rotulo: string;
  numero: number;
  formatar: (n: number) => string;
}) {
  return (
    <Reveal direcao="scale" className="h-full">
      <div className="card-elevated group h-full border border-border/60 p-4 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated-lg)]">
        <p className="text-xs text-muted-foreground">{rotulo}</p>
        <p className="mt-1 text-2xl font-black tracking-tight transition-colors group-hover:text-lavoura-terracotta">
          <Contador valor={numero} formatar={formatar} />
        </p>
      </div>
    </Reveal>
  );
}

type ModoGrafico = "diario" | "mensal";

function paraCsv(pontos: { rotulo: string; valor: number }[], tituloColuna: string): string {
  const escapar = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const linhas = [
    [tituloColuna, "Vendas"].map(escapar).join(","),
    ...pontos.map((p) => [p.rotulo, p.valor.toFixed(2)].map(escapar).join(",")),
  ];
  return linhas.join("\n");
}

function baixarCsv(conteudo: string, nomeArquivo: string) {
  const blob = new Blob([String.fromCharCode(0xfeff) + conteudo], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.click();
  URL.revokeObjectURL(url);
}

function SecaoGrafico({ filtroPagamento }: { filtroPagamento: FiltroPagamento }) {
  const [modo, setModo] = useState<ModoGrafico>("diario");
  const [referencia, setReferencia] = useState(() => new Date());
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);

  const intervalo = useMemo(() => {
    if (modo === "diario") {
      const inicio = new Date(referencia.getFullYear(), referencia.getMonth(), 1);
      const fim = new Date(referencia.getFullYear(), referencia.getMonth() + 1, 0, 23, 59, 59, 999);
      return { inicio, fim };
    }
    const inicio = new Date(referencia.getFullYear(), 0, 1);
    const fim = new Date(referencia.getFullYear(), 11, 31, 23, 59, 59, 999);
    return { inicio, fim };
  }, [modo, referencia]);

  const pedidos = useQuery({
    queryKey: ["dashboard-pedidos-grafico", modo, intervalo.inicio.toISOString()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pedidos_delivery")
        .select("data_pedido, status, valor_total, forma_pagamento")
        .gte("data_pedido", intervalo.inicio.toISOString())
        .lte("data_pedido", intervalo.fim.toISOString());
      if (error) throw error;
      return (data ?? []) as {
        data_pedido: string;
        status: string;
        valor_total: number | null;
        forma_pagamento: string | null;
      }[];
    },
  });

  const pontos = useMemo(() => {
    const naoCancelados = (pedidos.data ?? []).filter(
      (p) => p.status !== "cancelado" && passaFiltroPagamento(p.forma_pagamento, filtroPagamento),
    );
    if (modo === "diario") {
      const diasNoMes = new Date(referencia.getFullYear(), referencia.getMonth() + 1, 0).getDate();
      const porDia = new Map<number, number>();
      for (const p of naoCancelados) {
        const d = new Date(p.data_pedido);
        porDia.set(d.getDate(), (porDia.get(d.getDate()) ?? 0) + (p.valor_total ?? 0));
      }
      return Array.from({ length: diasNoMes }, (_, i) => ({
        rotulo: String(i + 1).padStart(2, "0"),
        valor: porDia.get(i + 1) ?? 0,
      }));
    }
    const porMes = new Map<number, number>();
    for (const p of naoCancelados) {
      const d = new Date(p.data_pedido);
      porMes.set(d.getMonth(), (porMes.get(d.getMonth()) ?? 0) + (p.valor_total ?? 0));
    }
    return MESES_ABREV.map((nome, i) => ({ rotulo: nome, valor: porMes.get(i) ?? 0 }));
  }, [pedidos.data, modo, referencia, filtroPagamento]);

  function navegar(delta: number) {
    setReferencia((atual) =>
      modo === "diario"
        ? new Date(atual.getFullYear(), atual.getMonth() + delta, 1)
        : new Date(atual.getFullYear() + delta, atual.getMonth(), 1),
    );
  }

  const tituloPeriodo =
    modo === "diario"
      ? `Mês de ${MESES_ABREV[referencia.getMonth()]}/${referencia.getFullYear()}`
      : `Ano de ${referencia.getFullYear()}`;

  return (
    <Reveal as="section" className="card-elevated space-y-4 border border-border/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative grid grid-cols-2 rounded-xl bg-secondary p-1 text-sm">
          <span
            aria-hidden
            className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-lavoura-forest shadow-card transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: modo === "diario" ? "translateX(0)" : "translateX(100%)" }}
          />
          <button
            onClick={() => setModo("diario")}
            className={`relative z-10 px-4 py-1.5 font-medium transition-colors duration-300 ${
              modo === "diario"
                ? "text-lavoura-cream"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Diário
          </button>
          <button
            onClick={() => setModo("mensal")}
            className={`relative z-10 px-4 py-1.5 font-medium transition-colors duration-300 ${
              modo === "mensal"
                ? "text-lavoura-cream"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Mensal
          </button>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Button variant="ghost" size="icon" className="size-7" onClick={() => navegar(-1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-32 text-center font-medium">{tituloPeriodo}</span>
          <Button variant="ghost" size="icon" className="size-7" onClick={() => navegar(1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl">Vendas por período ({tituloPeriodo})</h2>
        <div className="flex items-center gap-3 text-sm">
          <button
            onClick={() =>
              baixarCsv(
                paraCsv(pontos, modo === "diario" ? "Dia" : "Mês"),
                `vendas-${tituloPeriodo}.csv`,
              )
            }
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <Download className="size-3.5" /> Exportar
          </button>
          <button
            onClick={() => setMostrarDetalhes((v) => !v)}
            className="text-muted-foreground hover:text-foreground"
          >
            Detalhes {mostrarDetalhes ? "▲" : "▶"}
          </button>
        </div>
      </div>

      {pedidos.isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : (
        <ChartContainer config={CHART_CONFIG} className="aspect-auto h-72 w-full xl:h-96">
          <AreaChart data={pontos}>
            <defs>
              <linearGradient id="gradienteVendas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-vendas)" stopOpacity={0.5} />
                <stop offset="95%" stopColor="var(--color-vendas)" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="rotulo" tickLine={false} axisLine={false} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => formatarMoeda(v)}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="valor"
              stroke="var(--color-vendas)"
              fill="url(#gradienteVendas)"
              strokeWidth={2.5}
              animationDuration={1200}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ChartContainer>
      )}

      {mostrarDetalhes ? (
        <div className="max-h-56 overflow-y-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-3 py-1.5 font-medium">{modo === "diario" ? "Dia" : "Mês"}</th>
                <th className="px-3 py-1.5 font-medium">Vendas</th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((p) => (
                <tr key={p.rotulo} className="border-b last:border-0">
                  <td className="px-3 py-1.5">{p.rotulo}</td>
                  <td className="px-3 py-1.5">{formatarMoeda(p.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Reveal>
  );
}
