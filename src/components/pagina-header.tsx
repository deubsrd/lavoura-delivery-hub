import type { ReactNode } from "react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { MaskWords } from "@/components/motion";

/**
 * Cabeçalho padrão das páginas admin: botão de abrir o menu + título em
 * Fraunces subindo da máscara + linha terracota (mesma linguagem do site).
 */
export function PaginaHeader({
  titulo,
  descricao,
  acoes,
}: {
  titulo: string;
  descricao?: string | undefined;
  acoes?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1.5 rounded-xl transition hover:bg-secondary" />
          <h1 className="text-3xl sm:text-4xl">
            <MaskWords texto={titulo} atraso={0.05} />
          </h1>
        </div>
        <span
          className="line-accent enter-left mt-3 ml-8 block w-16"
          style={{ animationDelay: "0.25s" }}
        />
        {descricao ? (
          <p
            className="enter-up mt-3 ml-8 max-w-xl text-sm text-muted-foreground"
            style={{ animationDelay: "0.3s" }}
          >
            {descricao}
          </p>
        ) : null}
      </div>
      {acoes ? (
        <div className="enter-up flex flex-wrap gap-2" style={{ animationDelay: "0.2s" }}>
          {acoes}
        </div>
      ) : null}
    </div>
  );
}
