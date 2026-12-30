/**
 * Cálculo de autonomia do estoque: quanto tem, quanto gasta por dia e para
 * quantos dias dá.
 *
 * O consumo por dia vem das contagens diárias: soma só as quedas entre uma
 * contagem e a seguinte (quando a quantidade sobe é reposição, não consumo) e
 * divide pelos dias corridos entre a primeira e a última contagem da janela.
 * Enquanto não há pelo menos 2 dias de contagem, usa o consumo estimado
 * cadastrado no item.
 */

export type Status = "verde" | "amarelo" | "vermelho" | "sem_dados";

export type LancamentoConsumo = { data: string; quantidade: number };

export type Consumo = {
  /** Quantidade por dia (null = ainda não dá para saber). */
  porDia: number | null;
  /** "calculado" pelas contagens ou "estimado" pelo cadastro do item. */
  origem: "calculado" | "estimado" | null;
};

const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** lancamentos: do item, em qualquer ordem, de preferência só a janela desejada. */
export function consumoPorDia(
  lancamentos: LancamentoConsumo[],
  estimado: number | null | undefined,
): Consumo {
  const lista = [...lancamentos].sort((x, y) => x.data.localeCompare(y.data));
  if (lista.length >= 2) {
    const dias = diasEntre(lista[0]!.data, lista[lista.length - 1]!.data);
    if (dias >= 2) {
      let gasto = 0;
      for (let i = 1; i < lista.length; i++) {
        const queda = lista[i - 1]!.quantidade - lista[i]!.quantidade;
        if (queda > 0) gasto += queda;
      }
      return { porDia: gasto / dias, origem: "calculado" };
    }
  }
  if (estimado != null && estimado > 0) return { porDia: estimado, origem: "estimado" };
  return { porDia: null, origem: null };
}

export function autonomia(
  quantidade: number | null,
  consumo: Consumo,
  limites: { amarelo: number; vermelho: number },
): { dias: number | null; status: Status } {
  if (quantidade == null || consumo.porDia == null) return { dias: null, status: "sem_dados" };
  if (consumo.porDia === 0) return { dias: Infinity, status: "verde" };
  const dias = quantidade / consumo.porDia;
  const status: Status =
    dias <= limites.vermelho ? "vermelho" : dias <= limites.amarelo ? "amarelo" : "verde";
  return { dias, status };
}

export function formatarNumero(n: number): string {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: n < 10 ? 1 : 0 });
}

export function formatarDias(dias: number | null): string {
  if (dias == null) return "—";
  if (!Number.isFinite(dias)) return "sem consumo";
  if (dias < 1) return "menos de 1 dia";
  const d = Math.floor(dias);
  return `${d} ${d === 1 ? "dia" : "dias"}`;
}

export const STATUS_COR: Record<Status, string> = {
  verde: "bg-green-500/15 text-green-700 border-green-500/40",
  amarelo: "bg-amber-500/15 text-amber-700 border-amber-500/40",
  vermelho: "bg-destructive/15 text-destructive border-destructive/40",
  sem_dados: "bg-secondary text-muted-foreground border-transparent",
};
export const STATUS_LABEL: Record<Status, string> = {
  verde: "Confortável",
  amarelo: "Atenção",
  vermelho: "Crítico",
  sem_dados: "Sem dados",
};
