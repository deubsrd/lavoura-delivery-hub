import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { chaveDiaBoaVista } from "@/lib/lavoura";

/**
 * Faixa vermelha no topo de todas as telas enquanto a contagem do estoque de
 * hoje não estiver completa (todos os itens ativos contados hoje).
 */
export function AvisoContagem() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hoje = chaveDiaBoaVista(new Date().toISOString());

  const dados = useQuery({
    queryKey: ["aviso-contagem", hoje],
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data: at } = await supabase.from("atendentes").select("unidade_id").maybeSingle();
      if (!at?.unidade_id) return null;
      const [itens, lancs] = await Promise.all([
        supabase
          .from("itens")
          .select("id", { count: "exact", head: true })
          .eq("unidade_id", at.unidade_id)
          .eq("ativo", true),
        supabase
          .from("lancamentos_diarios")
          .select("item_id, itens!inner(ativo)")
          .eq("unidade_id", at.unidade_id)
          .eq("data", hoje)
          .eq("origem", "manual")
          .eq("itens.ativo", true),
      ]);
      if (itens.error || lancs.error) return null;
      return { total: itens.count ?? 0, contados: lancs.data?.length ?? 0 };
    },
  });

  if (!dados.data || dados.data.total === 0) return null;
  const faltam = dados.data.total - dados.data.contados;
  if (faltam <= 0) return null;

  return (
    <div className="flex items-center gap-2 bg-destructive px-4 py-2 text-sm font-semibold text-white">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        Contagem do estoque de hoje não feita: falta{faltam === 1 ? "" : "m"} {faltam}{" "}
        {faltam === 1 ? "item" : "itens"}.
      </span>
      {pathname !== "/estoque" ? (
        <Link
          to="/estoque"
          className="shrink-0 rounded-full bg-white px-3 py-1 text-xs text-destructive"
        >
          Contar agora
        </Link>
      ) : null}
    </div>
  );
}
