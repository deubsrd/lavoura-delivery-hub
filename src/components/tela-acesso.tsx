import type { ReactNode } from "react";
import { BellRing, KanbanSquare, Truck } from "lucide-react";

import { FundoLavoura, MaskWords } from "@/components/motion";

/**
 * Moldura das telas de acesso da equipe (login, recuperação e nova senha):
 * fundo escuro do site da franquia com bolhas e tambor girando, chamada à
 * esquerda no desktop e o cartão do formulário à direita.
 */
export function TelaAcesso({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center overflow-hidden px-5 py-10 text-primary-foreground">
      <FundoLavoura bolhas={16} />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <img
            src="/lavoura-logo-branco.svg"
            alt="Lavoura Lavanderia Autosserviço"
            className="enter-up h-12 w-auto"
          />
          <div className="enter-up kicker mt-10" style={{ animationDelay: "0.1s" }}>
            Painel da unidade
          </div>
          <h2 className="ttl mt-4 text-[clamp(40px,4.2vw,56px)]">
            <span className="tarja">
              <MaskWords texto="A fila da sua" atraso={0.15} />
            </span>
            <br />
            <span className="mask-word">
              <span style={{ animationDelay: "0.4s" }}>
                <span className="imp">unidade!</span>
              </span>
            </span>
            <span className="mt-3 block text-[0.38em] tracking-wide">
              <MaskWords texto="na palma da mão" atraso={0.55} />
            </span>
          </h2>
          <ul className="mt-10 space-y-4 text-primary-foreground/80">
            {[
              { icon: BellRing, texto: "Alerta sonoro a cada pedido novo" },
              { icon: KanbanSquare, texto: "Kanban do recebido ao entregue" },
              { icon: Truck, texto: "Motoboy, prazos e valores no mesmo lugar" },
            ].map((item, i) => (
              <li
                key={item.texto}
                className="enter-up flex items-center gap-3"
                style={{ animationDelay: `${0.75 + i * 0.12}s` }}
              >
                <span className="grid size-10 place-items-center rounded-xl bg-lavoura-terracotta shadow-[0_4px_0_#b85f33]">
                  <item.icon className="size-5 text-white" />
                </span>
                {item.texto}
              </li>
            ))}
          </ul>
        </div>

        <div className="enter-scale mx-auto w-full max-w-sm" style={{ animationDelay: "0.15s" }}>
          <div className="relative">
            <span className="absolute -top-4 right-6 z-10 rotate-[4deg] rounded-full border-[3px] border-[#fdfdfd] bg-lavoura-terracotta px-4 py-1.5 text-xs font-black tracking-widest text-white uppercase shadow-[0_6px_14px_rgba(0,0,0,0.25)]">
              Só equipe
            </span>
            <div className="relative rounded-[28px] border-4 border-[#fdfdfd] bg-[#fdfdfd] p-7 text-card-foreground shadow-[0_30px_60px_rgba(0,0,0,0.45)] sm:p-8">
              {children}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
