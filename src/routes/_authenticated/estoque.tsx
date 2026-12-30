import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Minus, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { garantirVinculoAtendente } from "@/lib/atendentes.functions";
import { PaginaHeader } from "@/components/pagina-header";
import { chaveDiaBoaVista, formatarMoeda } from "@/lib/lavoura";
import {
  autonomia,
  consumoPorDia,
  formatarDias,
  formatarNumero,
  STATUS_COR,
} from "@/lib/estoque-autonomia";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/estoque")({
  head: () => ({
    meta: [{ title: "Estoque — Lavoura" }, { name: "robots", content: "noindex" }],
  }),
  component: EstoquePage,
});

export type Categoria = "delivery" | "limpeza" | "lavagem" | "cafe" | "geladeira";
export const CATEGORIAS: Categoria[] = ["delivery", "limpeza", "lavagem", "cafe", "geladeira"];
export const CATEGORIA_LABEL: Record<Categoria, string> = {
  delivery: "Delivery",
  limpeza: "Limpeza",
  lavagem: "Lavagem",
  cafe: "Máquina de café",
  geladeira: "Para vender",
};
export type UnidadeMedida = "unidade" | "pacote" | "litro" | "rolo" | "galao" | "caixa" | "metro";
export const UNIDADES_MEDIDA: UnidadeMedida[] = [
  "unidade",
  "pacote",
  "litro",
  "metro",
  "rolo",
  "galao",
  "caixa",
];
export const UNIDADE_MEDIDA_LABEL: Record<UnidadeMedida, string> = {
  litro: "L",
  unidade: "un",
  pacote: "pct",
  rolo: "rolo",
  galao: "galão",
  caixa: "cx",
  metro: "m",
};
/** Nome da unidade embaixo da quantidade (singular e plural). */
export const UNIDADE_MEDIDA_CONTAGEM: Record<UnidadeMedida, [string, string]> = {
  litro: ["litro", "litros"],
  unidade: ["unidade", "unidades"],
  pacote: ["pacote", "pacotes"],
  rolo: ["rolo", "rolos"],
  galao: ["galão", "galões"],
  caixa: ["caixa", "caixas"],
  metro: ["metro", "metros"],
};
const UNIDADE_MEDIDA_NOME: Record<UnidadeMedida, string> = {
  litro: "Litro",
  unidade: "Unidade",
  pacote: "Pacote",
  rolo: "Rolo",
  galao: "Galão",
  caixa: "Caixa",
  metro: "Metro",
};
type Filtro = Categoria | "todos";
/** Janela usada para calcular o consumo por dia. */
const JANELA_DIAS = 14;

export type Item = {
  id: string;
  unidade_id: string;
  nome: string;
  categoria: Categoria;
  unidade_medida: UnidadeMedida;
  estoque_minimo: number;
  custo_unitario: number | null;
  limite_alerta_amarelo_dias: number;
  limite_alerta_vermelho_dias: number;
  consumo_diario_estimado: number | null;
  ordem: number;
  ativo: boolean;
};

export const CAMPOS_ITEM =
  "id, unidade_id, nome, categoria, unidade_medida, estoque_minimo, custo_unitario, limite_alerta_amarelo_dias, limite_alerta_vermelho_dias, consumo_diario_estimado, ordem, ativo";

type Lancamento = {
  id: string;
  item_id: string;
  data: string;
  quantidade: number;
  origem: string;
};

function EstoquePage() {
  const atendente = useQuery({
    queryKey: ["atendente-estoque"],
    queryFn: async () => {
      await garantirVinculoAtendente();
      const { data, error } = await supabase
        .from("atendentes")
        .select("id, unidade_id, role")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [categoria, setCategoria] = useState<Filtro>("todos");
  const [gerenciandoItens, setGerenciandoItens] = useState(false);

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
  if (!atendente.data) {
    return (
      <main className="mx-auto mt-16 max-w-md px-5 text-center">
        <h1 className="text-2xl">Sem vínculo</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seu usuário ainda não está vinculado a nenhuma unidade.
        </p>
      </main>
    );
  }

  const unidadeId = atendente.data.unidade_id;
  const souAdmin = atendente.data.role === "admin";

  return (
    <main className="stagger-children mx-auto w-full max-w-7xl space-y-5 px-5 py-8 lg:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <PaginaHeader titulo="Estoque" />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/estoque/compras" className="text-sm font-medium underline">
            Lista de compras
          </Link>
          <Link to="/estoque/autonomia" className="text-sm font-medium underline">
            Autonomia e alertas
          </Link>
          {souAdmin ? (
            <Button variant="outline" size="sm" onClick={() => setGerenciandoItens(true)}>
              <Settings2 className="size-4" /> Itens
            </Button>
          ) : null}
        </div>
      </div>

      <ResumoAutonomia unidadeId={unidadeId} />

      <div
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0"
        role="group"
        aria-label="Filtrar por categoria"
      >
        {(["todos", ...CATEGORIAS] as Filtro[]).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={categoria === c}
            onClick={() => setCategoria(c)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              categoria === c
                ? "border-lavoura-terracotta bg-lavoura-terracotta text-lavoura-cream shadow-[0_4px_12px_rgb(225_124_76/0.3)]"
                : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {c === "todos" ? "Todos" : CATEGORIA_LABEL[c]}
          </button>
        ))}
      </div>

      <ContagemDiaria unidadeId={unidadeId} categoria={categoria} usuarioId={atendente.data.id} />

      {souAdmin ? (
        <Dialog open={gerenciandoItens} onOpenChange={setGerenciandoItens}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-2xl">Itens de estoque</DialogTitle>
              <DialogDescription>
                Cadastre e edite os itens contados no dia a dia.
              </DialogDescription>
            </DialogHeader>
            <GerenciarItens unidadeId={unidadeId} />
          </DialogContent>
        </Dialog>
      ) : null}
    </main>
  );
}

function ContagemDiaria({
  unidadeId,
  categoria,
  usuarioId,
}: {
  unidadeId: string;
  categoria: Filtro;
  usuarioId: string;
}) {
  const queryClient = useQueryClient();
  const hoje = chaveDiaBoaVista(new Date().toISOString());

  const itens = useQuery({
    queryKey: ["itens", unidadeId, categoria],
    queryFn: async () => {
      let consulta = supabase
        .from("itens")
        .select(CAMPOS_ITEM)
        .eq("unidade_id", unidadeId)
        .eq("ativo", true);
      if (categoria !== "todos") consulta = consulta.eq("categoria", categoria);
      const { data, error } = await consulta.order("ordem").order("nome");
      if (error) throw error;
      return (data ?? []) as Item[];
    },
  });

  // Lançamentos da janela de cálculo: dão a contagem de hoje, a referência
  // anterior e o consumo por dia de cada item.
  const desde = chaveDiaBoaVista(new Date(Date.now() - JANELA_DIAS * 86_400_000).toISOString());
  const lancamentos = useQuery({
    queryKey: ["lancamentos-recentes", unidadeId, categoria, hoje],
    enabled: (itens.data?.length ?? 0) > 0,
    queryFn: async () => {
      const itemIds = (itens.data ?? []).map((i) => i.id);
      const { data, error } = await supabase
        .from("lancamentos_diarios")
        .select("id, item_id, data, quantidade, origem")
        .in("item_id", itemIds)
        .gte("data", desde)
        .order("data", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Lancamento[];
    },
  });

  // Contagem às cegas: o campo começa vazio (nada de sugerir o número de
  // ontem), para a atendente olhar a prateleira de verdade. Só vem preenchido
  // o que já foi contado hoje.
  const [quantidades, setQuantidades] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    if (!lancamentos.data) return;
    setQuantidades((atual) => {
      const proximo = { ...atual };
      for (const l of lancamentos.data!) {
        if (l.data === hoje && !(l.item_id in proximo)) proximo[l.item_id] = l.quantidade;
      }
      return proximo;
    });
  }, [lancamentos.data, hoje]);

  const confirmarMutation = useMutation({
    mutationFn: async () => {
      const linhas = (itens.data ?? [])
        .filter((item) => quantidades[item.id] !== undefined)
        .map((item) => ({
          item_id: item.id,
          unidade_id: unidadeId,
          data: hoje,
          quantidade: quantidades[item.id]!,
          usuario_id: usuarioId,
          origem: "manual",
        }));
      if (!linhas.length) throw new Error("vazio");
      const { error } = await supabase
        .from("lancamentos_diarios")
        .upsert(linhas as never, { onConflict: "item_id,data" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Contagem do dia salva.");
      queryClient.invalidateQueries({ queryKey: ["lancamentos-recentes"] });
      queryClient.invalidateQueries({ queryKey: ["resumo-autonomia"] });
      queryClient.invalidateQueries({ queryKey: ["aviso-contagem"] });
      queryClient.invalidateQueries({ queryKey: ["lista-compras"] });
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && e.message === "vazio"
          ? "Conte pelo menos um item antes de salvar."
          : "Não foi possível salvar a contagem. Tente de novo.",
      ),
  });

  if (itens.isLoading) {
    return <p className="text-sm text-muted-foreground">Carregando itens…</p>;
  }
  if ((itens.data ?? []).length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        Nenhum item cadastrado
        {categoria === "todos" ? "" : ` em ${CATEGORIA_LABEL[categoria].toLowerCase()}`} ainda. Use
        o botão "Itens" acima pra cadastrar.
      </p>
    );
  }

  const lancamentosPorItem = new Map(
    (itens.data ?? []).map((item) => [
      item.id,
      (lancamentos.data ?? []).filter((l) => l.item_id === item.id),
    ]),
  );

  const cartao = (item: Item) => {
    const doItem = lancamentosPorItem.get(item.id) ?? [];
    const atualizadoHoje = doItem.some((l) => l.data === hoje);
    const digitado = quantidades[item.id];
    const valor = digitado ?? 0;
    // A contagem que está sendo digitada entra no cálculo como a de hoje.
    const anteriores = doItem.filter((l) => l.data !== hoje);
    const historico =
      digitado === undefined ? anteriores : [...anteriores, { data: hoje, quantidade: digitado }];
    const consumo = consumoPorDia(historico, item.consumo_diario_estimado);
    // A autonomia só aparece depois de contar: antes disso mostraria o número de ontem.
    const aut = autonomia(digitado ?? null, consumo, {
      amarelo: item.limite_alerta_amarelo_dias,
      vermelho: item.limite_alerta_vermelho_dias,
    });
    const medida = UNIDADE_MEDIDA_LABEL[item.unidade_medida];

    return (
      <div
        key={item.id}
        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card ${
          atualizadoHoje ? "bg-card" : "border-lavoura-terracotta/50 bg-lavoura-terracotta/5"
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-medium">{item.nome}</p>
            {!atualizadoHoje ? (
              <Badge variant="outline" className="text-xs font-normal text-accent">
                Falta contar
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {consumo.porDia != null
              ? `Gasta ${formatarNumero(consumo.porDia)} ${medida}/dia${consumo.origem === "estimado" ? " (estimado)" : ""}`
              : "Consumo aparece após 2 dias de contagem"}
          </p>
          {aut.status !== "sem_dados" ? (
            <span
              className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_COR[aut.status]}`}
            >
              {aut.status === "vermelho" ? <AlertTriangle className="size-3" /> : null}
              Dura {formatarDias(aut.dias)}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() =>
              setQuantidades((q) => ({
                ...q,
                [item.id]: Math.max(0, (q[item.id] ?? 1) - 1),
              }))
            }
          >
            <Minus className="size-3.5" />
          </Button>
          <label className="flex w-20 flex-col items-center gap-0.5">
            <Input
              type="number"
              min={0}
              inputMode="decimal"
              placeholder="?"
              value={digitado ?? ""}
              onChange={(e) =>
                setQuantidades((q) => ({
                  ...q,
                  [item.id]:
                    e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-center"
            />
            <span className="text-[11px] font-medium leading-none text-muted-foreground">
              {UNIDADE_MEDIDA_CONTAGEM[item.unidade_medida][valor === 1 ? 0 : 1]}
            </span>
          </label>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => setQuantidades((q) => ({ ...q, [item.id]: (q[item.id] ?? 0) + 1 }))}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
      </div>
    );
  };

  const lista = itens.data ?? [];
  const contados = lista.filter((i) => quantidades[i.id] !== undefined).length;
  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-lavoura-terracotta/30 bg-lavoura-terracotta/5 p-3 text-sm">
        <b>Faça a contagem ao chegar na loja.</b> Olhe a prateleira e conte só as{" "}
        <b>embalagens fechadas</b> (pacote, caixa, galão). A embalagem já aberta não entra.
      </p>
      {categoria === "todos" ? (
        CATEGORIAS.filter((c) => lista.some((i) => i.categoria === c)).map((c) => (
          <section key={c} className="space-y-2 pt-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {CATEGORIA_LABEL[c]}
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {lista.filter((i) => i.categoria === c).map(cartao)}
            </div>
          </section>
        ))
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">{lista.map(cartao)}</div>
      )}

      <Button
        onClick={() => confirmarMutation.mutate()}
        disabled={confirmarMutation.isPending}
        variant="lavoura"
        className="w-full"
      >
        {confirmarMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
        Salvar contagem ({contados} de {lista.length})
      </Button>
    </div>
  );
}

function GerenciarItens({ unidadeId }: { unidadeId: string }) {
  const queryClient = useQueryClient();
  const [editando, setEditando] = useState<Item | "novo" | null>(null);

  const itens = useQuery({
    queryKey: ["itens-admin", unidadeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("itens")
        .select(CAMPOS_ITEM)
        .eq("unidade_id", unidadeId)
        .order("ordem")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as Item[];
    },
  });

  async function alternarAtivo(item: Item) {
    const { error } = await supabase
      .from("itens")
      .update({ ativo: !item.ativo } as never)
      .eq("id", item.id);
    if (error) {
      toast.error("Não foi possível atualizar o item.");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["itens-admin"] });
    queryClient.invalidateQueries({ queryKey: ["itens"] });
  }

  if (editando) {
    return (
      <FormularioItem
        unidadeId={unidadeId}
        item={editando === "novo" ? null : editando}
        onSalvo={() => {
          setEditando(null);
          queryClient.invalidateQueries({ queryKey: ["itens-admin"] });
          queryClient.invalidateQueries({ queryKey: ["itens"] });
        }}
        onCancelar={() => setEditando(null)}
      />
    );
  }

  return (
    <div className="space-y-3">
      <Button variant="outline" onClick={() => setEditando("novo")}>
        <Plus className="size-4" /> Novo item
      </Button>
      <div className="space-y-2">
        {(itens.data ?? []).map((item) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-2 rounded-xl border bg-card p-3 text-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card ${
              item.ativo ? "" : "opacity-50"
            }`}
          >
            <button type="button" className="min-w-0 text-left" onClick={() => setEditando(item)}>
              <p className="font-medium">{item.nome}</p>
              <p className="text-xs text-muted-foreground">
                {CATEGORIA_LABEL[item.categoria]} · mín. {item.estoque_minimo}{" "}
                {UNIDADE_MEDIDA_LABEL[item.unidade_medida]}
                {item.consumo_diario_estimado
                  ? ` · gasta ~${formatarNumero(item.consumo_diario_estimado)}/dia`
                  : ""}
                {item.custo_unitario ? ` · ${formatarMoeda(item.custo_unitario)}` : ""}
              </p>
            </button>
            <Button variant="ghost" size="sm" onClick={() => alternarAtivo(item)}>
              {item.ativo ? "Desativar" : "Ativar"}
            </Button>
          </div>
        ))}
        {(itens.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum item cadastrado ainda.</p>
        ) : null}
      </div>
    </div>
  );
}

function FormularioItem({
  unidadeId,
  item,
  onSalvo,
  onCancelar,
}: {
  unidadeId: string;
  item: Item | null;
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const [nome, setNome] = useState(item?.nome ?? "");
  const [categoria, setCategoria] = useState<Categoria>(item?.categoria ?? "delivery");
  const [consumoEstimado, setConsumoEstimado] = useState(
    item?.consumo_diario_estimado != null ? String(item.consumo_diario_estimado) : "",
  );
  const [unidadeMedida, setUnidadeMedida] = useState<UnidadeMedida>(
    item?.unidade_medida ?? "unidade",
  );
  const [estoqueMinimo, setEstoqueMinimo] = useState(String(item?.estoque_minimo ?? 0));
  const [custoUnitario, setCustoUnitario] = useState(
    item?.custo_unitario != null ? String(item.custo_unitario) : "",
  );
  const [limiteAmarelo, setLimiteAmarelo] = useState(String(item?.limite_alerta_amarelo_dias ?? 7));
  const [limiteVermelho, setLimiteVermelho] = useState(
    String(item?.limite_alerta_vermelho_dias ?? 3),
  );
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    if (!nome.trim()) {
      toast.error("Informe o nome do item.");
      return;
    }
    setSalvando(true);
    try {
      const payload = {
        unidade_id: unidadeId,
        nome: nome.trim(),
        categoria,
        unidade_medida: unidadeMedida,
        estoque_minimo: Number(estoqueMinimo) || 0,
        custo_unitario: custoUnitario ? Number(custoUnitario) : null,
        limite_alerta_amarelo_dias: Number(limiteAmarelo) || 7,
        limite_alerta_vermelho_dias: Number(limiteVermelho) || 3,
        consumo_diario_estimado: consumoEstimado ? Number(consumoEstimado.replace(",", ".")) : null,
      };
      const { error } = item
        ? await supabase
            .from("itens")
            .update(payload as never)
            .eq("id", item.id)
        : await supabase.from("itens").insert(payload as never);
      if (error) throw error;
      toast.success(item ? "Item atualizado." : "Item cadastrado.");
      onSalvo();
    } catch {
      toast.error("Não foi possível salvar o item.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <div className="space-y-1">
        <Label>Nome</Label>
        <Input value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Categoria</Label>
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as Categoria)}
            className="h-10 w-full cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
          >
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {CATEGORIA_LABEL[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label>Unidade de medida</Label>
          <select
            value={unidadeMedida}
            onChange={(e) => setUnidadeMedida(e.target.value as UnidadeMedida)}
            className="h-10 w-full cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
          >
            {UNIDADES_MEDIDA.map((u) => (
              <option key={u} value={u}>
                {UNIDADE_MEDIDA_NOME[u]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Estoque mínimo</Label>
          <Input
            type="number"
            min={0}
            value={estoqueMinimo}
            onChange={(e) => setEstoqueMinimo(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Custo unitário (opcional)</Label>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={custoUnitario}
            onChange={(e) => setCustoUnitario(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Gasta por dia (estimado)</Label>
        <Input
          type="number"
          min={0}
          step="0.1"
          inputMode="decimal"
          placeholder="Ex.: 2"
          value={consumoEstimado}
          onChange={(e) => setConsumoEstimado(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Usado na autonomia até ter 2 dias de contagem. Depois o sistema calcula sozinho.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Alerta amarelo (dias)</Label>
          <Input
            type="number"
            min={0}
            value={limiteAmarelo}
            onChange={(e) => setLimiteAmarelo(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label>Alerta vermelho (dias)</Label>
          <Input
            type="number"
            min={0}
            value={limiteVermelho}
            onChange={(e) => setLimiteVermelho(e.target.value)}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancelar} className="flex-1">
          Cancelar
        </Button>
        <Button onClick={salvar} disabled={salvando} variant="lavoura" className="flex-1">
          {salvando ? <Loader2 className="size-4 animate-spin" /> : null}
          Salvar
        </Button>
      </div>
    </div>
  );
}

/** Topo da página: quantos itens estão críticos ou em atenção, de todas as categorias. */
function ResumoAutonomia({ unidadeId }: { unidadeId: string }) {
  const hoje = chaveDiaBoaVista(new Date().toISOString());
  const desde = chaveDiaBoaVista(new Date(Date.now() - JANELA_DIAS * 86_400_000).toISOString());
  const dados = useQuery({
    queryKey: ["resumo-autonomia", unidadeId, hoje],
    queryFn: async () => {
      const [itens, lancs] = await Promise.all([
        supabase.from("itens").select(CAMPOS_ITEM).eq("unidade_id", unidadeId).eq("ativo", true),
        supabase
          .from("lancamentos_diarios")
          .select("item_id, data, quantidade")
          .eq("unidade_id", unidadeId)
          .gte("data", desde),
      ]);
      if (itens.error) throw itens.error;
      if (lancs.error) throw lancs.error;
      return { itens: (itens.data ?? []) as Item[], lancs: lancs.data ?? [] };
    },
  });
  if (!dados.data || dados.data.itens.length === 0) return null;

  let criticos = 0;
  let atencao = 0;
  let contadosHoje = 0;
  for (const item of dados.data.itens) {
    const doItem = dados.data.lancs
      .filter((l) => l.item_id === item.id)
      .sort((a, b) => a.data.localeCompare(b.data));
    if (doItem.some((l) => l.data === hoje)) contadosHoje++;
    const ultimo = doItem[doItem.length - 1];
    const aut = autonomia(
      ultimo?.quantidade ?? null,
      consumoPorDia(doItem, item.consumo_diario_estimado),
      { amarelo: item.limite_alerta_amarelo_dias, vermelho: item.limite_alerta_vermelho_dias },
    );
    if (aut.status === "vermelho") criticos++;
    if (aut.status === "amarelo") atencao++;
  }
  const total = dados.data.itens.length;

  return (
    <div className="grid grid-cols-3 gap-2 sm:max-w-xl">
      <Link
        to="/estoque/autonomia"
        className={`rounded-xl border p-3 ${criticos ? STATUS_COR.vermelho : "bg-card"}`}
      >
        <p className="text-2xl font-bold leading-none">{criticos}</p>
        <p className="mt-1 text-xs">Críticos</p>
      </Link>
      <Link
        to="/estoque/autonomia"
        className={`rounded-xl border p-3 ${atencao ? STATUS_COR.amarelo : "bg-card"}`}
      >
        <p className="text-2xl font-bold leading-none">{atencao}</p>
        <p className="mt-1 text-xs">Em atenção</p>
      </Link>
      <div className="rounded-xl border bg-card p-3">
        <p className="text-2xl font-bold leading-none">
          {contadosHoje}
          <span className="text-sm font-medium text-muted-foreground">/{total}</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Contados hoje</p>
      </div>
    </div>
  );
}
