import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Clock,
  Gift,
  Truck,
  Sparkles,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";

import {
  DrumRing,
  FundoLavoura,
  Magnetico,
  MaskWords,
  Marquee,
  OndaDivisoria,
  Reveal,
  ScrollProgress,
  VideoNaTela,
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
      <span className="relative block h-[1.12em]">
        <span className="mask-word">
          <span key={palavra}>
            <span className="imp">{palavra}!</span>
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

/** Reel em um celular, com botão para ligar o som. */
function CelularReel() {
  const [mudo, setMudo] = useState(true);
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div
        aria-hidden
        className="absolute -inset-4 rotate-[-4deg] rounded-[3rem] bg-lavoura-terracotta/90 shadow-[0_8px_0_#b85f33]"
      />
      <div className="float-slow relative">
        <div className="relative aspect-[9/16] overflow-hidden rounded-[2.6rem] border-[10px] border-lavoura-night bg-lavoura-night shadow-[0_30px_60px_rgba(26,36,32,0.45)]">
          <span
            aria-hidden
            className="absolute top-2 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-lavoura-night"
          />
          <VideoNaTela
            src="/delivery/reel-delivery.mp4"
            poster="/delivery/reel-delivery-poster.jpg"
            mudo={mudo}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={() => setMudo((m) => !m)}
            className="tag-glass absolute right-3 bottom-3 z-10 cursor-pointer py-2 transition hover:bg-black/60"
            aria-label={mudo ? "Ligar o som do vídeo" : "Desligar o som do vídeo"}
          >
            {mudo ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            {mudo ? "Som" : "Mudo"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Card de foto/vídeo com legenda, borda branca e leve inclinação. */
function CardMidia({
  children,
  legenda,
  inclinacao,
  className = "",
}: {
  children: ReactNode;
  legenda: string;
  inclinacao: string;
  className?: string;
}) {
  return (
    <figure
      className={`group relative overflow-hidden rounded-[1.75rem] border-[5px] border-white bg-lavoura-sand shadow-[0_18px_40px_rgba(26,36,32,0.18)] transition-transform duration-500 hover:rotate-0 hover:-translate-y-1 ${inclinacao} ${className}`}
    >
      <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-105">
        {children}
      </div>
      <figcaption className="card-dark-glass absolute bottom-3 left-3 flex items-center gap-2 px-3 py-2 text-xs font-extrabold tracking-wide text-white uppercase">
        <span className="size-2 rounded-full bg-lavoura-terracotta" />
        {legenda}
      </figcaption>
    </figure>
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
    titulo: "Lava, seca e dobra",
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

            <div className="enter-up kicker mt-9" style={{ animationDelay: "0.08s" }}>
              Lavanderia de autosserviço
            </div>
            <div className="enter-up mt-3" style={{ animationDelay: "0.16s" }}>
              <span className="tag-glass">
                <Clock className="wiggle size-4 text-lavoura-sky" />
                Busca e entrega{unidade?.nome ? ` · ${unidade.nome}` : ""}
              </span>
            </div>

            <h1 className="ttl mt-7 text-[clamp(44px,11vw,92px)]">
              <span className="tarja">
                <MaskWords texto="Sua roupa" atraso={0.3} />
              </span>
              <PalavraRotativa alinhamento={temMidia ? "md:items-start" : ""} />
            </h1>

            <p
              className="enter-up mx-auto mt-6 max-w-xl text-[clamp(17px,1.7vw,21px)] text-primary-foreground/85"
              style={{ animationDelay: "0.55s" }}
            >
              Faça seu pedido em{" "}
              <b className="font-black text-primary-foreground">menos de um minuto</b> pelo celular.
              A gente busca, lava, dobra e devolve na sua porta.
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
                  className="btn-lavoura btn-lavoura-lg group"
                >
                  <Truck className="size-5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  Pedir delivery
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Magnetico>
              <a href="#como-funciona" className="bridge">
                Como funciona <i>↓</i>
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
            <span className="text-2xl font-black tracking-tight text-lavoura-night uppercase sm:text-3xl">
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
            <span className="kicker" style={{ color: "#2f86b8" }}>
              Simples assim
            </span>
          </Reveal>
          <Reveal atraso={0.08}>
            <h2 className="ttl mt-4 text-[clamp(34px,6.2vw,64px)]">
              <span className="tarja">Como</span> <span className="imp">funciona!</span>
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
                <span className="absolute -top-3 right-1 text-[6.5rem] leading-none font-black text-lavoura-sand transition-colors duration-500 group-hover:text-lavoura-terracotta/15">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="organic-blob relative grid size-14 place-items-center bg-lavoura-sand transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                  <item.icon className="size-6 text-lavoura-terracotta" />
                </span>
                <h3 className="relative mt-6 text-2xl uppercase">{item.titulo}</h3>
                <p className="relative mt-2 text-sm/relaxed text-muted-foreground">{item.texto}</p>
              </article>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ── Chega assim: fotos e vídeos reais das entregas ───── */}
      <section className="relative overflow-hidden bg-lavoura-sand/60 py-20 sm:py-28">
        <div
          aria-hidden
          className="pulse-soft absolute -top-20 -left-20 h-80 w-80 rounded-full bg-lavoura-sky/10 blur-[100px]"
        />
        <div className="relative mx-auto max-w-6xl px-5 md:px-8">
          <div className="text-center">
            <Reveal>
              <span className="kicker" style={{ color: "#2f86b8" }}>
                Do jeito que chega
              </span>
            </Reveal>
            <Reveal atraso={0.08}>
              <h2 className="ttl mt-4 text-[clamp(34px,6.2vw,64px)]">
                <span className="tarja">Chega assim</span>
                <br />
                <span className="imp">na sua porta!</span>
              </h2>
            </Reveal>
            <Reveal atraso={0.16}>
              <p className="mx-auto mt-4 max-w-md text-muted-foreground">
                Roupa lavada, seca, dobrada e embalada, com laço e um mimo em cada pedido.
              </p>
            </Reveal>
          </div>

          <div className="mt-14 grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <Reveal direcao="right" className="lg:col-span-5">
              <CelularReel />
            </Reveal>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:col-span-7">
              <Reveal atraso={0.05} direcao="up">
                <CardMidia
                  legenda="Laço e mimo"
                  inclinacao="-rotate-[1.5deg]"
                  className="aspect-[4/5]"
                >
                  <img
                    src="/delivery/pacotes-presente.jpg"
                    alt="Pacotes de roupa limpa embalados com laço verde, tag da Lavoura e bombom"
                    loading="lazy"
                    className="h-full w-full object-cover object-[50%_60%]"
                  />
                </CardMidia>
              </Reveal>
              <Reveal atraso={0.15} direcao="up">
                <CardMidia
                  legenda="Pronta pra guardar"
                  inclinacao="rotate-[1.5deg]"
                  className="aspect-[4/5]"
                >
                  <VideoNaTela
                    src="/delivery/pacotes-laco.mp4"
                    poster="/delivery/pacotes-laco-poster.jpg"
                    className="h-full w-full object-cover"
                  />
                </CardMidia>
              </Reveal>
              <Reveal atraso={0.25} direcao="up" className="col-span-2">
                <CardMidia
                  legenda="Dobrada e embalada"
                  inclinacao="rotate-[-0.5deg]"
                  className="aspect-[2/1]"
                >
                  <img
                    src="/delivery/pacote-dobrado.jpg"
                    alt="Pacote de roupas dobradas e embaladas em plástico, pronto para entrega"
                    loading="lazy"
                    className="h-full w-full object-cover object-[50%_45%]"
                  />
                </CardMidia>
              </Reveal>
            </div>
          </div>

          <Reveal className="mt-12 text-center">
            <Link
              to="/$slug/pedido"
              params={{ slug: SLUG_UNIDADE_HOME }}
              className="btn-lavoura btn-lavoura-lg group"
            >
              <Gift className="size-5" /> Quero receber assim
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── Chamada final ──────────────────────────────────── */}
      <section className="px-5 pt-20 pb-16 md:px-8">
        <Reveal direcao="scale" className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-[2rem] px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
            <FundoLavoura bolhas={10} tambor={false} />
            <VideoNaTela
              src="/delivery/pacotes-laco.mp4"
              poster="/delivery/pacotes-laco-poster.jpg"
              className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-lavoura-night via-lavoura-night/60 to-lavoura-night/30"
            />
            <DrumRing className="absolute -bottom-48 -left-40 z-[1] h-[28rem] w-[28rem] opacity-50" />
            <div className="relative z-10">
              <h2 className="ttl text-[clamp(32px,6vw,60px)]">
                <span className="tarja">Hoje é dia de</span>
                <br />
                <span className="imp">não lavar roupa!</span>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-primary-foreground/75">
                Peça agora e acompanhe o prazo de retorno direto na confirmação.
              </p>
              <Magnetico className="mt-8">
                <Link
                  to="/$slug/pedido"
                  params={{ slug: SLUG_UNIDADE_HOME }}
                  className="btn-lavoura btn-lavoura-lg group"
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
