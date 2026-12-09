import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Star,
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
  Parallax,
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
function CelularReel({ className = "max-w-[300px]" }: { className?: string }) {
  const [mudo, setMudo] = useState(true);
  return (
    <div className={`relative mx-auto w-full ${className}`}>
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

const DEPOIMENTOS = [
  {
    src: "/delivery/depoimento-1.jpg",
    alt: "Cliente no WhatsApp: Excelente serviço, muito satisfeito como sempre",
    inclinacao: "-rotate-2",
    deslocamento: "w-full md:w-[60%] md:self-start",
  },
  {
    src: "/delivery/depoimento-3.jpg",
    alt: "Cliente no WhatsApp: Muito obrigada, vocês me salvaram",
    inclinacao: "rotate-[1.5deg]",
    deslocamento: "w-full md:w-[60%] md:self-end",
  },
  {
    src: "/delivery/depoimento-2.jpg",
    alt: "Cliente no WhatsApp: Vocês estão de parabéns",
    inclinacao: "-rotate-1",
    deslocamento: "w-full md:w-[62%] md:self-start md:ml-[8%]",
  },
];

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
          className={`relative z-10 mx-auto w-full max-w-6xl px-5 pt-12 pb-24 sm:pt-16 sm:pb-32 md:px-8 ${"grid items-center gap-12 md:grid-cols-12"}`}
        >
          <div className={"text-center md:col-span-7 md:text-left"}>
            <img
              src="/lavoura-logo-branco.svg"
              alt="Lavoura Lavanderia Autosserviço"
              className={`enter-up h-12 w-auto transition-transform duration-300 hover:scale-105 sm:h-14 ${"mx-auto md:mx-0"}`}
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

            <h1 className="ttl mt-7 text-[clamp(44px,11vw,92px)] md:text-[clamp(48px,6vw,84px)]">
              <span className="tarja">
                <MaskWords texto="Sua roupa" atraso={0.3} />
              </span>
              <PalavraRotativa alinhamento="md:items-start" />
            </h1>

            <p
              className="enter-up mx-auto mt-6 max-w-xl text-[clamp(17px,1.7vw,21px)] text-primary-foreground/85 md:mx-0"
              style={{ animationDelay: "0.55s" }}
            >
              Faça seu pedido em{" "}
              <b className="font-black text-primary-foreground">menos de um minuto</b> pelo celular.
              A gente busca, lava, seca, dobra e devolve na sua porta.
            </p>

            <div
              className={`enter-up mt-9 flex flex-wrap items-center gap-4 ${"justify-center md:justify-start"}`}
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
          ) : (
            <div className="enter-right relative md:col-span-5" style={{ animationDelay: "0.35s" }}>
              <CelularReel className="max-w-[230px] sm:max-w-[270px]" />
              {/* Foto "flutuando" ao lado do celular */}
              <div
                className="float-slow absolute bottom-10 -left-2 w-28 sm:-left-6 sm:w-36"
                style={{ animationDelay: "-3s" }}
              >
                <div className="rotate-[-8deg] overflow-hidden rounded-2xl border-4 border-white shadow-[0_14px_30px_rgba(0,0,0,0.4)]">
                  <img
                    src="/delivery/pacotes-presente.jpg"
                    alt="Pacote de roupa limpa com laço verde e bombom"
                    className="aspect-square w-full object-cover object-[45%_55%]"
                  />
                </div>
                <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rotate-[-4deg] rounded-full border-2 border-white bg-lavoura-terracotta px-2.5 py-1 text-[10px] font-black tracking-wider whitespace-nowrap text-white uppercase shadow-[0_3px_0_#b85f33]">
                  Com laço e mimo
                </span>
              </div>
              <span className="wiggle absolute top-6 -right-1 rotate-[8deg] rounded-full border-[3px] border-white bg-lavoura-forest px-3 py-1.5 text-xs font-black tracking-wider text-white uppercase shadow-[0_4px_0_rgba(0,0,0,0.3)] sm:right-2">
                Hoje mesmo!
              </span>
            </div>
          )}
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

      {/* ── Depoimentos reais (prints do WhatsApp) ─────────── */}
      <section className="grain relative overflow-hidden py-20 text-primary-foreground sm:py-28">
        <FundoLavoura bolhas={12} tambor={false} />
        <DrumRing className="absolute -top-56 -left-48 z-[1] h-[32rem] w-[32rem] opacity-40" />
        <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
          <div className="text-center">
            <Reveal>
              <span className="kicker">Direto do WhatsApp</span>
            </Reveal>
            <Reveal atraso={0.08}>
              <h2 className="ttl mt-4 text-[clamp(34px,6vw,62px)]">
                <span className="tarja">Quem pediu,</span>
                <br />
                <span className="imp">aprovou!</span>
              </h2>
            </Reveal>
            <Reveal atraso={0.16}>
              <div
                className="mt-5 flex items-center justify-center gap-1.5"
                aria-label="5 estrelas"
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star
                    key={i}
                    className="enter-scale size-6 fill-lavoura-terracotta text-lavoura-terracotta"
                    style={{ animationDelay: `${0.3 + i * 0.1}s` }}
                  />
                ))}
              </div>
            </Reveal>
          </div>

          <div className="mx-auto mt-14 flex max-w-4xl flex-col gap-8 md:gap-7">
            {DEPOIMENTOS.map((d, i) => (
              <Reveal key={d.src} atraso={i * 0.12} direcao="up" className={d.deslocamento}>
                <div className="float-slow" style={{ animationDelay: `${-i * 2.5}s` }}>
                  <figure
                    className={`group relative transition-transform duration-500 hover:rotate-0 ${d.inclinacao}`}
                  >
                    <span className="absolute -top-3 -left-3 z-10 grid size-10 place-items-center rounded-full border-[3px] border-white bg-lavoura-terracotta text-xl leading-none font-black text-white shadow-[0_4px_0_#b85f33]">
                      &ldquo;
                    </span>
                    <div className="overflow-hidden rounded-[1.5rem] border-[5px] border-white bg-[#0b141a] shadow-[0_24px_50px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:-translate-y-1">
                      <img src={d.src} alt={d.alt} loading="lazy" className="w-full" />
                    </div>
                  </figure>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal atraso={0.3}>
            <p className="mt-12 text-center text-sm text-primary-foreground/60">
              Mensagens reais de clientes do delivery. Números de telefone ocultados.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Com laço e mimo: colagem de fotos com parallax ───── */}
      <section className="relative overflow-hidden bg-lavoura-sand/60 py-20 sm:py-28">
        <div
          aria-hidden
          className="pulse-soft absolute -top-20 -right-20 h-80 w-80 rounded-full bg-lavoura-sky/10 blur-[100px]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-5 md:grid-cols-2 md:gap-12 md:px-8">
          <Reveal direcao="right" className="relative mx-auto w-full max-w-[440px] pb-16 md:pb-10">
            <Parallax velocidade={0.06}>
              <div className="rotate-[-3deg] overflow-hidden rounded-[2rem] border-[6px] border-white shadow-[0_24px_50px_rgba(26,36,32,0.22)]">
                <img
                  src="/delivery/pacotes-presente.jpg"
                  alt="Pacotes de roupa limpa embalados com laço verde, tag da Lavoura e bombom"
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover object-[50%_60%] transition-transform duration-700 hover:scale-105"
                />
              </div>
            </Parallax>
            <Parallax velocidade={-0.1} className="absolute -right-3 bottom-0 w-[58%] sm:-right-8">
              <div className="rotate-[5deg] overflow-hidden rounded-[1.5rem] border-[6px] border-white shadow-[0_20px_40px_rgba(26,36,32,0.28)]">
                <img
                  src="/delivery/pacote-dobrado.jpg"
                  alt="Pacote de roupas dobradas e embaladas em plástico, pronto para entrega"
                  loading="lazy"
                  className="aspect-square w-full object-cover object-[50%_45%]"
                />
              </div>
            </Parallax>
            <span className="spin-slow absolute -top-6 -left-4 grid size-24 place-items-center rounded-full border-[3px] border-white bg-lavoura-terracotta text-center text-[11px] leading-tight font-black tracking-wide text-white uppercase shadow-[0_6px_0_#b85f33]">
              <span className="rotate-[-12deg]">
                Mimo em
                <br />
                cada pedido
              </span>
            </span>
          </Reveal>

          <div className="text-center md:text-left">
            <Reveal>
              <span className="kicker" style={{ color: "#2f86b8" }}>
                Do jeito que chega
              </span>
            </Reveal>
            <Reveal atraso={0.08}>
              <h2 className="ttl mt-4 text-[clamp(34px,5.6vw,60px)]">
                <span className="tarja">Com laço</span>
                <br />
                <span className="imp">e mimo!</span>
              </h2>
            </Reveal>
            <Reveal atraso={0.16}>
              <p className="mx-auto mt-5 max-w-md text-muted-foreground md:mx-0">
                Sua roupa volta para casa cheirosa, dobrada e embalada com carinho, pronta para ir
                direto para o armário.
              </p>
            </Reveal>
            <ul className="mx-auto mt-7 grid max-w-md grid-cols-2 gap-3 md:mx-0">
              {["Lavada", "Seca", "Dobrada", "Embalada com laço"].map((item, i) => (
                <Reveal as="li" key={item} atraso={0.2 + i * 0.08} direcao="left">
                  <span className="flex items-center gap-2.5 rounded-2xl border-2 border-white bg-white/80 px-3 py-2.5 text-sm font-extrabold shadow-card">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lavoura-terracotta text-white">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {item}
                  </span>
                </Reveal>
              ))}
            </ul>
            <Reveal atraso={0.5} className="mt-9">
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
        </div>
      </section>

      {/* ── Chamada final ──────────────────────────────────── */}
      <section className="px-5 pt-20 pb-16 md:px-8">
        <Reveal direcao="scale" className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-[2rem] px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-16 md:text-left">
            <FundoLavoura bolhas={10} tambor={false} />
            <VideoNaTela
              src="/delivery/pacotes-laco.mp4"
              poster="/delivery/pacotes-laco-poster.jpg"
              className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-lavoura-night via-lavoura-night/60 to-lavoura-night/30"
            />
            <DrumRing className="absolute -bottom-48 -left-40 z-[1] h-[28rem] w-[28rem] opacity-50" />
            <div className="relative z-10 grid items-center gap-10 md:grid-cols-[1fr_auto]">
              <div>
                <h2 className="ttl text-[clamp(32px,5.4vw,58px)]">
                  <span className="tarja">Hoje é dia de</span>
                  <br />
                  <span className="imp">não lavar roupa!</span>
                </h2>
                <p className="mx-auto mt-4 max-w-md text-primary-foreground/75 md:mx-0">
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
              <Parallax velocidade={0.05} className="mx-auto w-48 sm:w-56">
                <div className="rotate-[4deg] overflow-hidden rounded-[1.75rem] border-[5px] border-white shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
                  <VideoNaTela
                    src="/delivery/pacotes-laco.mp4"
                    poster="/delivery/pacotes-laco-poster.jpg"
                    className="aspect-[4/5] w-full object-cover"
                  />
                </div>
              </Parallax>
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
