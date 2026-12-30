import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Share2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { garantirVinculoAtendente } from "@/lib/atendentes.functions";
import { PaginaHeader } from "@/components/pagina-header";
import { Button } from "@/components/ui/button";
import { chaveDiaBoaVista } from "@/lib/lavoura";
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

export const Route = createFileRoute("/_authenticated/estoque/compras")({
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
  return <ListaCompras unidadeId={atendente.data.unidade_id} />;
}

function ListaCompras({ unidadeId }: { unidadeId: string }) {
  const hoje = chaveDiaBoaVista(new Date().toISOString());
  const desde = chaveDiaBoaVista(new Date(Date.now() - JANELA_DIAS * 86_400_000).toISOString());
  const [prazo, setPrazo] = useState<(typeof PRAZOS)[number]>(15);

  // Itens marcados como comprados: ficam guardados neste aparelho até o dia acabar.
  const chaveComprados = `lavoura-compras-${unidadeId}-${hoje}`;
  const [comprados, setComprados] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(chaveComprados);
      if (salvo) setComprados(new Set(JSON.parse(salvo) as string[]));
    } catch {
      // sem armazenamento no navegador: a marcação vale só enquanto a tela estiver aberta
    }
  }, [chaveComprados]);
  function alternar(id: string) {
    setComprados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      try {
        localStorage.setItem(chaveComprados, JSON.stringify([...novo]));
      } catch {
        // idem
      }
      return novo;
    });
  }

  const dados = useQuery({
    queryKey: ["lista-compras", unidadeId, hoje],
    queryFn: async () => {
      const [itens, lancs] = await Promise.all([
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
      ]);
      if (itens.error) throw itens.error;
      if (lancs.error) throw lancs.error;
      return { itens: (itens.data ?? []) as Item[], lancs: lancs.data ?? [] };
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

  const pendentes = linhas.filter((l) => !comprados.has(l.id));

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
                  const feito = comprados.has(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => alternar(l.id)}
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
                        <span className="block text-xs text-muted-foreground">
                          Tem {formatarNumero(l.tem)} {nomeMedida(l, l.tem)}
                          {l.porDia != null
                            ? ` · gasta ${formatarNumero(l.porDia)}/dia${l.estimado ? " (estimado)" : ""}`
                            : ""}
                        </span>
                        <span
                          className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_COR[l.status]}`}
                        >
                          {l.tem === 0 ? "Acabou" : `Dura ${formatarDias(l.dias)}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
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
            Toque no item para marcar como comprado. A quantidade sugerida cobre {prazo} dias de
            consumo; quando o consumo ainda não é conhecido, sugere 1.
          </p>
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
    </main>
  );
}
