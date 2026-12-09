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
          <h2 className="mt-10 text-5xl leading-[1.05] xl:text-6xl">
            <MaskWords texto="A fila da sua" atraso={0.15} />{" "}
            <span className="mask-word">
              <span style={{ animationDelay: "0.4s" }}>
                <span className="text-gradient-warm italic">unidade</span>
              </span>
            </span>
            <br />
            <MaskWords texto="na palma da mão." atraso={0.5} />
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
                <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/10 backdrop-blur-sm">
                  <item.icon className="size-5 text-lavoura-gold" />
                </span>
                {item.texto}
              </li>
            ))}
          </ul>
        </div>

        <div className="enter-scale mx-auto w-full max-w-sm" style={{ animationDelay: "0.15s" }}>
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-2 rotate-[-2deg] rounded-[2rem] bg-lavoura-terracotta/20"
            />
            <div className="relative rounded-[1.75rem] bg-card p-7 text-card-foreground shadow-[0_30px_80px_rgba(0,0,0,0.4)] sm:p-8">
              {children}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
