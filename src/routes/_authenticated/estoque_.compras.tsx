import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Loader2, Share2, ShoppingCart, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { garantirVinculoAtendente } from "@/lib/atendentes.functions";
import { PaginaHeader } from "@/components/pagina-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { chaveDiaBoaVista, formatarMoeda } from "@/lib/lavoura";
import {
  autonomia,
  consumoPorDia,
  formatarDias,
  formatarNumero,
  STATUS_COR,
  type Status,
} from "@/lib/estoque-autonomia";
import {
  CAMPOS_ITEM,
  CATEGORIA_LABEL,
  CATEGORIAS,
  UNIDADE_MEDIDA_CONTAGEM,
  type Item,
} from "./estoque";

export const Route = createFileRoute("/_authenticated/estoque_/compras")({
  head: () => ({
    meta: [{ title: "Lista de compras — Lavoura" }, { name: "robots", content: "noindex" }],
  }),
  component: ComprasPage,
});

/** Entra na lista o que dura isso ou menos. */
const LIMITE_DIAS = 7;
/** Janela das contagens usada no consumo por dia. */
const JANELA_DIAS = 14;
const PRAZOS = [15, 30] as const;

type Linha = Item & {
  tem: number;
  porDia: number | null;
  estimado: boolean;
  dias: number | null;
  status: Status;
  comprar: number;
};

type Compra = {
  id: string;
  item_id: string;
  data: string;
  quantidade: number;
  preco_unitario: number | null;
  local: string | null;
};

const nomeMedida = (item: Item, n: number) =>
  UNIDADE_MEDIDA_CONTAGEM[item.unidade_medida][n === 1 ? 0 : 1];

function ComprasPage() {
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

  if (atendente.isLoading) {
    return <main className="p-8 text-sm text-muted-foreground">Carregando…</main>;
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
  return <ListaCompras unidadeId={atendente.data.unidade_id} usuarioId={atendente.data.id} />;
}

function ListaCompras({ unidadeId, usuarioId }: { unidadeId: string; usuarioId: string }) {
  const hoje = chaveDiaBoaVista(new Date().toISOString());
  const desde = chaveDiaBoaVista(new Date(Date.now() - JANELA_DIAS * 86_400_000).toISOString());
  const [prazo, setPrazo] = useState<(typeof PRAZOS)[number]>(15);

  const queryClient = useQueryClient();
  const [aberto, setAberto] = useState<Linha | null>(null);

  const dados = useQuery({
    queryKey: ["lista-compras", unidadeId, hoje],
    queryFn: async () => {
      const [itens, lancs, compras] = await Promise.all([
        supabase
          .from("itens")
          .select(CAMPOS_ITEM)
          .eq("unidade_id", unidadeId)
          .eq("ativo", true)
          .order("ordem")
          .order("nome"),
        supabase
          .from("lancamentos_diarios")
          .select("item_id, data, quantidade")
          .eq("unidade_id", unidadeId)
          .gte("data", desde),
        supabase
          .from("compras_estoque")
          .select("id, item_id, data, quantidade, preco_unitario, local")
          .eq("unidade_id", unidadeId)
          .order("data", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(500),
      ]);
      if (itens.error) throw itens.error;
      if (lancs.error) throw lancs.error;
      if (compras.error) throw compras.error;
      return {
        itens: (itens.data ?? []) as Item[],
        lancs: lancs.data ?? [],
        compras: (compras.data ?? []) as Compra[],
      };
    },
  });

  if (dados.isLoading) {
    return <main className="p-8 text-sm text-muted-foreground">Carregando…</main>;
  }

  const linhas: Linha[] = [];
  let semContagem = 0;
  for (const item of dados.data?.itens ?? []) {
    const doItem = (dados.data?.lancs ?? [])
      .filter((l) => l.item_id === item.id)
      .sort((a, b) => a.data.localeCompare(b.data));
    const ultimo = doItem[doItem.length - 1];
    if (!ultimo) {
      semContagem++;
      continue;
    }
    const consumo = consumoPorDia(doItem, item.consumo_diario_estimado);
    const aut = autonomia(ultimo.quantidade, consumo, {
      amarelo: item.limite_alerta_amarelo_dias,
      vermelho: item.limite_alerta_vermelho_dias,
    });
    const acabando = aut.dias != null && aut.dias <= LIMITE_DIAS;
    const zerado = ultimo.quantidade === 0;
    if (!acabando && !zerado) continue;
    // Quanto comprar para durar o prazo escolhido; sem consumo conhecido, sugere 1.
    const comprar =
      consumo.porDia != null && consumo.porDia > 0
        ? Math.max(1, Math.ceil(consumo.porDia * prazo - ultimo.quantidade))
        : 1;
    linhas.push({
      ...item,
      tem: ultimo.quantidade,
      porDia: consumo.porDia,
      estimado: consumo.origem === "estimado",
      dias: aut.dias,
      status: zerado ? "vermelho" : aut.status,
      comprar,
    });
  }
  linhas.sort((a, b) => (a.dias ?? -1) - (b.dias ?? -1));

  const compras = dados.data?.compras ?? [];
  const compraDeHoje = (id: string) => compras.find((c) => c.item_id === id && c.data === hoje);
  const ultimaCompra = (id: string) => compras.find((c) => c.item_id === id && c.data !== hoje);
  const locais = [...new Set(compras.map((c) => c.local).filter((l): l is string => !!l))];
  const pendentes = linhas.filter((l) => !compraDeHoje(l.id));
  const gastoHoje = compras
    .filter((c) => c.data === hoje && c.preco_unitario != null)
    .reduce((t, c) => t + c.quantidade * (c.preco_unitario ?? 0), 0);

  function texto() {
    const blocos = CATEGORIAS.map((c) => {
      const daCat = pendentes.filter((l) => l.categoria === c);
      if (!daCat.length) return null;
      return [
        `*${CATEGORIA_LABEL[c]}*`,
        ...daCat.map((l) => `• ${l.nome}: ${l.comprar} ${nomeMedida(l, l.comprar)}`),
      ].join("\n");
    }).filter(Boolean);
    const data = new Date().toLocaleDateString("pt-BR");
    return `🛒 Lista de compras Lavoura (${data})\n\n${blocos.join("\n\n")}`;
  }
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto());
      toast.success("Lista copiada. É só colar no WhatsApp.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  }
  async function compartilhar() {
    try {
      await navigator.share({ text: texto() });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copiar();
    }
  }
  const podeCompartilhar = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <main className="stagger-children mx-auto max-w-3xl space-y-5 px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PaginaHeader titulo="Lista de compras" />
        <Link to="/estoque" className="text-sm font-medium underline">
          Contagem diária
        </Link>
      </div>

      <p className="text-sm text-muted-foreground">
        Entra aqui tudo o que dura {LIMITE_DIAS} dias ou menos, ou que já acabou, pela última
        contagem do estoque.
      </p>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Comprar para</span>
        {PRAZOS.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={prazo === n}
            onClick={() => setPrazo(n)}
            className={`rounded-full border px-3 py-1 font-medium transition ${
              prazo === n
                ? "border-lavoura-terracotta bg-lavoura-terracotta text-lavoura-cream shadow-[0_4px_12px_rgb(225_124_76/0.3)]"
                : "bg-card hover:bg-secondary"
            }`}
          >
            {n} dias
          </button>
        ))}
      </div>

      {linhas.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          <ShoppingCart className="mx-auto mb-2 size-6" />
          Nada para comprar agora: tudo dura mais de {LIMITE_DIAS} dias.
        </div>
      ) : (
        <>
          {CATEGORIAS.filter((c) => linhas.some((l) => l.categoria === c)).map((c) => (
            <section key={c} className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {CATEGORIA_LABEL[c]}
              </h2>
              {linhas
                .filter((l) => l.categoria === c)
                .map((l) => {
                  const hojeComprado = compraDeHoje(l.id);
                  const feito = !!hojeComprado;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setAberto(l)}
                      aria-pressed={feito}
                      className={`flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition hover:shadow-card ${
                        feito ? "opacity-50" : ""
                      }`}
                    >
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${
                          feito
                            ? "border-lavoura-terracotta bg-lavoura-terracotta text-white"
                            : "border-input"
                        }`}
                      >
                        {feito ? <Check className="size-4" /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block font-medium ${feito ? "line-through" : ""}`}>
                          {l.nome}
                        </span>
                        <span className="block text-sm">
                          Tem <b>{formatarNumero(l.tem)}</b> {nomeMedida(l, l.tem)}
                          <span className="text-xs text-muted-foreground">
                            {l.porDia != null
                              ? ` · gasta ${formatarNumero(l.porDia)}/dia${l.estimado ? " (estimado)" : ""}`
                              : ""}
                          </span>
                        </span>
                        {hojeComprado ? (
                          <span className="block text-xs font-medium text-green-700">
                            Comprado: {formatarNumero(hojeComprado.quantidade)}{" "}
                            {nomeMedida(l, hojeComprado.quantidade)}
                            {hojeComprado.preco_unitario != null
                              ? ` · ${formatarMoeda(hojeComprado.preco_unitario)} cada`
                              : ""}
                            {hojeComprado.local ? ` · ${hojeComprado.local}` : ""}
                          </span>
                        ) : null}
                        <span
                          className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_COR[l.status]}`}
                        >
                          {l.tem === 0 ? "Acabou" : `Dura ${formatarDias(l.dias)}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[11px] text-muted-foreground">Comprar</span>
                        <span className="block text-lg font-bold leading-none">{l.comprar}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {nomeMedida(l, l.comprar)}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </section>
          ))}

          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              variant="lavoura"
              onClick={podeCompartilhar ? compartilhar : copiar}
              disabled={!pendentes.length}
            >
              {podeCompartilhar ? <Share2 className="size-4" /> : <Copy className="size-4" />}
              {podeCompartilhar ? "Enviar lista" : "Copiar lista"}
            </Button>
            {podeCompartilhar ? (
              <Button variant="outline" onClick={copiar} disabled={!pendentes.length}>
                <Copy className="size-4" /> Copiar lista
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Toque no item para registrar a compra (quantidade, preço e onde). A quantidade sugerida
            cobre {prazo} dias de consumo; quando o consumo ainda não é conhecido, sugere 1.
          </p>
          {gastoHoje > 0 ? (
            <p className="rounded-xl border bg-card p-3 text-sm">
              Gasto nas compras de hoje: <b>{formatarMoeda(gastoHoje)}</b>
            </p>
          ) : null}
        </>
      )}

      {semContagem > 0 ? (
        <p className="text-xs text-muted-foreground">
          {semContagem}{" "}
          {semContagem === 1 ? "item ainda não foi contado" : "itens ainda não foram contados"} e
          não entra{semContagem === 1 ? "" : "m"} na lista.{" "}
          <Link to="/estoque" className="underline">
            Fazer a contagem
          </Link>
        </p>
      ) : null}
      <RegistrarCompra
        linha={aberto}
        hoje={hoje}
        unidadeId={unidadeId}
        usuarioId={usuarioId}
        jaComprado={aberto ? compraDeHoje(aberto.id) : undefined}
        ultima={aberto ? ultimaCompra(aberto.id) : undefined}
        locais={locais}
        onFechar={() => setAberto(null)}
        onSalvo={() => {
          setAberto(null);
          queryClient.invalidateQueries({ queryKey: ["lista-compras"] });
        }}
      />
    </main>
  );
}

function RegistrarCompra({
  linha,
  hoje,
  unidadeId,
  usuarioId,
  jaComprado,
  ultima,
  locais,
  onFechar,
  onSalvo,
}: {
  linha: Linha | null;
  hoje: string;
  unidadeId: string;
  usuarioId: string;
  jaComprado: Compra | undefined;
  ultima: Compra | undefined;
  locais: string[];
  onFechar: () => void;
  onSalvo: () => void;
}) {
  return (
    <Dialog open={!!linha} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="sm:max-w-md">
        {linha ? (
          <FormCompra
            key={linha.id}
            linha={linha}
            hoje={hoje}
            unidadeId={unidadeId}
            usuarioId={usuarioId}
            jaComprado={jaComprado}
            ultima={ultima}
            locais={locais}
            onSalvo={onSalvo}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const paraNumero = (v: string) => Number(v.replace(",", "."));

function FormCompra({
  linha,
  hoje,
  unidadeId,
  usuarioId,
  jaComprado,
  ultima,
  locais,
  onSalvo,
}: {
  linha: Linha;
  hoje: string;
  unidadeId: string;
  usuarioId: string;
  jaComprado: Compra | undefined;
  ultima: Compra | undefined;
  locais: string[];
  onSalvo: () => void;
}) {
  const [quantidade, setQuantidade] = useState(String(linha.comprar));
  const [preco, setPreco] = useState(
    ultima?.preco_unitario != null ? String(ultima.preco_unitario).replace(".", ",") : "",
  );
  const [local, setLocal] = useState(ultima?.local ?? "");
  const qtd = paraNumero(quantidade);
  const unit = preco.trim() ? paraNumero(preco) : null;
  const total = unit != null && qtd > 0 ? unit * qtd : null;

  const salvar = useMutation({
    mutationFn: async () => {
      if (!(qtd > 0)) throw new Error("Informe a quantidade comprada.");
      if (unit != null && !(unit >= 0)) throw new Error("Preço inválido.");
      const { error } = await supabase.from("compras_estoque").insert({
        unidade_id: unidadeId,
        item_id: linha.id,
        data: hoje,
        quantidade: qtd,
        preco_unitario: unit,
        local: local.trim() || null,
        usuario_id: usuarioId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Compra registrada.");
      onSalvo();
    },
    onError: (e) =>
      toast.error(e instanceof Error && e.message ? e.message : "Não foi possível registrar."),
  });

  const desfazer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("compras_estoque").delete().eq("id", jaComprado!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Compra desfeita.");
      onSalvo();
    },
    onError: () => toast.error("Não foi possível desfazer."),
  });

  const medidas = UNIDADE_MEDIDA_CONTAGEM[linha.unidade_medida];

  if (jaComprado) {
    return (
      <>
        <DialogHeader>
          <DialogTitle className="text-2xl">{linha.nome}</DialogTitle>
          <DialogDescription>Compra registrada hoje.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1 rounded-xl border bg-card p-3 text-sm">
          <p>
            <b>{formatarNumero(jaComprado.quantidade)}</b>{" "}
            {medidas[jaComprado.quantidade === 1 ? 0 : 1]}
          </p>
          {jaComprado.preco_unitario != null ? (
            <p>
              {formatarMoeda(jaComprado.preco_unitario)} cada · total{" "}
              <b>{formatarMoeda(jaComprado.preco_unitario * jaComprado.quantidade)}</b>
            </p>
          ) : null}
          {jaComprado.local ? <p>Onde: {jaComprado.local}</p> : null}
        </div>
        <Button variant="outline" onClick={() => desfazer.mutate()} disabled={desfazer.isPending}>
          {desfazer.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Undo2 className="size-4" />
          )}
          Desfazer compra
        </Button>
      </>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        salvar.mutate();
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">{linha.nome}</DialogTitle>
        <DialogDescription>
          Tem {formatarNumero(linha.tem)} {medidas[linha.tem === 1 ? 0 : 1]} agora.
          {ultima
            ? ` Última compra: ${ultima.preco_unitario != null ? `${formatarMoeda(ultima.preco_unitario)} cada` : "sem preço"}${ultima.local ? ` em ${ultima.local}` : ""} (${ultima.data.split("-").reverse().join("/")}).`
            : ""}
        </DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="compra-qtd">Quantidade ({medidas[1]})</Label>
          <Input
            id="compra-qtd"
            inputMode="decimal"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="compra-preco">Preço de cada (R$)</Label>
          <Input
            id="compra-preco"
            inputMode="decimal"
            placeholder="0,00"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="compra-local">Onde está comprando</Label>
        <Input
          id="compra-local"
          list="compra-locais"
          placeholder="Ex.: Atacadão"
          maxLength={120}
          value={local}
          onChange={(e) => setLocal(e.target.value)}
        />
        <datalist id="compra-locais">
          {locais.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </div>
      {total != null && Number.isFinite(total) ? (
        <p className="text-sm">
          Total: <b>{formatarMoeda(total)}</b>
        </p>
      ) : null}
      <Button type="submit" variant="lavoura" className="w-full" disabled={salvar.isPending}>
        {salvar.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Check className="size-4" />
        )}
        Registrar compra
      </Button>
    </form>
  );
}
