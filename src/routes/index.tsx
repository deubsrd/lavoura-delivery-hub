import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Truck, Sparkles, ShieldCheck } from "lucide-react";

import {
  DrumRing,
  FundoLavoura,
  Magnetico,
  MaskWords,
  Marquee,
  OndaDivisoria,
  Reveal,
  ScrollProgress,
} from "@/components/motion";

import { getUnidadeBySlug } from "@/lib/pedidos.functions";

// A home pública ainda não é multi-unidade de verdade (link fixo abaixo já
// aponta pra essa mesma unidade) — a mídia de propaganda exibida aqui é a
// configurada pra ela em Configurações > Identificação.
const SLUG_UNIDADE_HOME = "boa-vista";

const PALAVRAS_ROTATIVAS = ["lavada", "seca", "dobrada", "cheirosa", "em casa"];

/**
 * "Sua roupa [palavra]" com a palavra trocando sozinha a cada ~2,4s. Cada
 * troca remonta o span (key), então a palavra nova sobe de dentro da máscara
 * — mesmo movimento dos títulos do site da franquia.
 */
function PalavraRotativa({ alinhamento = "" }: { alinhamento?: string }) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => setIndice((i) => (i + 1) % PALAVRAS_ROTATIVAS.length), 2400);
    return () => clearTimeout(id);
  }, [indice]);

  const palavra = PALAVRAS_ROTATIVAS[indice] ?? "";

  return (
    <span className={`flex flex-col items-center ${alinhamento}`}>
      {/* Altura fixa: a palavra muda de largura, mas a linha não pode pular. */}
      <span className="relative block h-[4.6rem] sm:h-[6.4rem]">
        <span className="mask-word">
          <span key={palavra}>
            <span className="text-gradient-warm font-display text-6xl leading-[1.15] font-bold italic sm:text-8xl">
              {palavra}
            </span>
          </span>
        </span>
      </span>
      <span className="mt-3 flex gap-1.5">
        {PALAVRAS_ROTATIVAS.map((p, i) => (
          <span
            key={p}
            className={`h-1 rounded-full transition-all duration-500 ${
              i === indice ? "w-6 bg-lavoura-terracotta" : "w-1.5 bg-primary-foreground/25"
            }`}
          />
        ))}
      </span>
    </span>
  );
}

const PASSOS = [
  {
    icon: Truck,
    titulo: "A gente busca",
    texto: "O motoboy retira os cestos no endereço que você informar.",
  },
  {
    icon: Sparkles,
    titulo: "Lavamos e dobramos",
    texto: "Suas roupas passam pela unidade e voltam prontas para usar.",
  },
  {
    icon: ShieldCheck,
    titulo: "Prazo combinado",
    texto: "Você recebe o horário previsto de retorno na confirmação do pedido.",
  },
];

export const Route = createFileRoute("/")({
  loader: async () => {
    // A home é a porta de entrada pública do site inteiro — nunca pode
    // quebrar por causa de um dado opcional (a mídia de propaganda). Se a
    // busca falhar por qualquer motivo (rede, coluna nova ainda não
    // migrada no banco, etc.), cai pro layout sem mídia em vez de derrubar
    // a página inteira.
    try {
      const unidade = await getUnidadeBySlug({ data: { slug: SLUG_UNIDADE_HOME } });
      return { unidade };
    } catch (err) {
      console.error("[home] falha ao buscar dados da unidade", err);
      return { unidade: null };
    }
  },
  head: () => ({
    meta: [
      { title: "Lavoura — Lavanderia autosserviço com busca e entrega" },
      {
        name: "description",
        content:
          "Peça a busca e entrega das suas roupas na Lavoura. Formulário rápido, prazo transparente e acompanhamento do pedido pela unidade.",
      },
      {
        property: "og:title",
        content: "Lavoura — Lavanderia autosserviço com busca e entrega",
      },
      {
        property: "og:description",
        content:
          "Peça a busca e entrega das suas roupas na Lavoura. Formulário rápido, prazo transparente e acompanhamento do pedido pela unidade.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { unidade } = Route.useLoaderData();
  const midiaUrl = unidade?.midia_propaganda_url ?? null;
  const midiaTipo = unidade?.midia_propaganda_tipo ?? null;
  const temMidia = midiaUrl !== null && midiaTipo !== null;

  return (
    <main className="min-h-screen overflow-x-hidden bg-background">
      <ScrollProgress />

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden text-primary-foreground">
        <FundoLavoura bolhas={18} />

        <div
          className={`relative z-10 mx-auto w-full max-w-6xl px-5 pt-12 pb-24 sm:pt-16 sm:pb-32 md:px-8 ${
            temMidia ? "grid items-center gap-12 md:grid-cols-12" : ""
          }`}
        >
          <div
            className={
              temMidia ? "text-center md:col-span-7 md:text-left" : "mx-auto max-w-2xl text-center"
            }
          >
            <img
              src="/lavoura-logo-branco.svg"
              alt="Lavoura Lavanderia Autosserviço"
              className={`enter-up h-12 w-auto transition-transform duration-300 hover:scale-105 sm:h-14 ${
                temMidia ? "mx-auto md:mx-0" : "mx-auto"
              }`}
            />

            <div className="enter-up mt-8" style={{ animationDelay: "0.12s" }}>
              <span className="tag-glass">
                <Clock className="wiggle size-4 text-lavoura-gold" />
                Busca e entrega{unidade?.nome ? ` · ${unidade.nome}` : ""}
              </span>
            </div>

            <h1 className="mt-6">
              <span className="block text-2xl font-medium text-primary-foreground/75 sm:text-3xl">
                <MaskWords texto="Sua roupa" atraso={0.3} />
              </span>
              <PalavraRotativa alinhamento={temMidia ? "md:items-start" : ""} />
            </h1>

            <p
              className="enter-up mt-6 text-base/relaxed text-primary-foreground/80 sm:text-lg"
              style={{ animationDelay: "0.55s" }}
            >
              Faça seu pedido em menos de um minuto pelo celular. A gente busca, lava, dobra e
              devolve na sua porta.
            </p>

            <div
              className={`enter-up mt-9 flex flex-wrap items-center gap-4 ${
                temMidia ? "justify-center md:justify-start" : "justify-center"
              }`}
              style={{ animationDelay: "0.7s" }}
            >
              <Magnetico>
                <Link
                  to="/$slug/pedido"
                  params={{ slug: SLUG_UNIDADE_HOME }}
                  className="btn-lavoura group rounded-full px-7 py-3.5 text-base"
                >
                  <Truck className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  Pedir delivery
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Magnetico>
              <a
                href="#como-funciona"
                className="link-underline text-sm font-medium text-primary-foreground/80 transition hover:text-primary-foreground"
              >
                Como funciona
              </a>
            </div>
          </div>

          {temMidia ? (
            <div className="enter-right relative md:col-span-5" style={{ animationDelay: "0.4s" }}>
              <div className="float-slow">
                <div className="absolute -inset-3 rotate-[-3deg] rounded-[2.2rem] bg-lavoura-terracotta/20" />
                <div className="absolute -inset-3 rotate-[2deg] rounded-[2.2rem] border border-white/10" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
                  {midiaTipo === "video" ? (
                    <video
                      src={midiaUrl ?? undefined}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={midiaUrl ?? undefined}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-lavoura-forest/70 via-transparent to-transparent" />
                  <div className="card-dark-glass absolute right-4 bottom-4 left-4 flex items-center gap-3 p-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lavoura-terracotta">
                      <Sparkles className="size-5 text-white" />
                    </span>
                    <span className="text-sm leading-tight">
                      <span className="block font-semibold">Lavada, seca e dobrada</span>
                      <span className="text-primary-foreground/70">Pronta para usar</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <OndaDivisoria />
      </section>

      {/* ── Faixa infinita ─────────────────────────────────── */}
      <Marquee duracao={28} className="border-b border-border/60 py-5">
        {["Lavada", "Seca", "Dobrada", "Cheirosa", "Na sua porta", "Busca e entrega"].map((p) => (
          <span key={p} className="flex items-center gap-6 pr-6">
            <span className="font-display text-2xl font-semibold text-lavoura-forest italic sm:text-3xl">
              {p}
            </span>
            <span className="size-2 rounded-full bg-lavoura-terracotta" />
          </span>
        ))}
      </Marquee>

      {/* ── Como funciona ──────────────────────────────────── */}
      <section
        id="como-funciona"
        className="relative mx-auto max-w-6xl scroll-mt-8 px-5 py-20 sm:py-28 md:px-8"
      >
        <div
          aria-hidden
          className="pulse-soft absolute top-10 right-0 h-72 w-72 rounded-full bg-lavoura-terracotta/5 blur-[100px]"
        />

        <div className="relative text-center">
          <Reveal>
            <span className="tag-organic">
              <Sparkles className="size-3.5 text-lavoura-terracotta" /> Simples assim
            </span>
          </Reveal>
          <Reveal atraso={0.08}>
            <h2 className="mt-5 text-4xl text-balance sm:text-5xl">
              Como <span className="text-gradient-warm">funciona</span>
            </h2>
          </Reveal>
          <Reveal atraso={0.16}>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">
              Três passos e sua roupa volta pronta, sem você sair de casa.
            </p>
          </Reveal>
        </div>

        <ol className="relative mt-14 grid gap-5 md:grid-cols-3">
          {PASSOS.map((item, i) => (
            <Reveal as="li" key={item.titulo} atraso={i * 0.12} direcao="up">
              <article className="card-elevated card-elevated-hover group relative h-full overflow-hidden p-7">
                <span className="absolute -top-4 -right-2 font-display text-[7rem] leading-none font-bold text-lavoura-sand/70 transition-colors duration-500 group-hover:text-lavoura-terracotta/15">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="organic-blob relative grid size-14 place-items-center bg-lavoura-sand transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                  <item.icon className="size-6 text-lavoura-terracotta" />
                </span>
                <h3 className="relative mt-6 text-2xl">{item.titulo}</h3>
                <p className="relative mt-2 text-sm/relaxed text-muted-foreground">{item.texto}</p>
              </article>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── Chamada final ──────────────────────────────────── */}
      <section className="px-5 pb-16 md:px-8">
        <Reveal direcao="scale" className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-[2rem] px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
            <FundoLavoura bolhas={10} tambor={false} />
            <DrumRing className="absolute -bottom-48 -left-40 z-[1] h-[28rem] w-[28rem] opacity-50" />
            <div className="relative z-10">
              <h2 className="text-3xl text-balance sm:text-5xl">
                Hoje é dia de <span className="text-gradient-warm italic">não lavar roupa</span>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-primary-foreground/75">
                Peça agora e acompanhe o prazo de retorno direto na confirmação.
              </p>
              <Magnetico className="mt-8">
                <Link
                  to="/$slug/pedido"
                  params={{ slug: SLUG_UNIDADE_HOME }}
                  className="btn-lavoura group rounded-full px-7 py-3.5 text-base"
                >
                  <Truck className="size-5" /> Fazer meu pedido
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Magnetico>
            </div>
          </div>
        </Reveal>

        <Reveal className="mx-auto mt-8 max-w-6xl">
          <div className="flex flex-col items-center justify-between gap-3 border-t pt-6 text-sm text-muted-foreground sm:flex-row">
            <img src="/lavoura-logo-verde.svg" alt="Lavoura" className="h-7 w-auto opacity-80" />
            <p>
              É da equipe Lavoura?{" "}
              <Link to="/painel" className="link-underline font-medium text-foreground">
                Acessar o painel da unidade
              </Link>
            </p>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
