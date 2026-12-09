/**
 * Motion da Lavoura — mesma linguagem do site da franquia (bolhas de sabão,
 * tambor de máquina girando, palavras subindo de uma máscara, revelação ao
 * rolar, números contando), feita só com CSS + hooks, sem dependência nova.
 * As classes usadas aqui estão em src/styles.css (seção "Motion").
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

/* ── Hook: elemento entrou na tela ── */
export function useEmTela<T extends Element>(opcoes?: {
  uma_vez?: boolean | undefined;
  limiar?: number | undefined;
}) {
  const ref = useRef<T | null>(null);
  const [visivel, setVisivel] = useState(false);
  const umaVez = opcoes?.uma_vez ?? true;
  const limiar = opcoes?.limiar ?? 0.15;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            setVisivel(true);
            if (umaVez) obs.disconnect();
          } else if (!umaVez) {
            setVisivel(false);
          }
        }
      },
      { threshold: limiar },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [umaVez, limiar]);

  return { ref, visivel };
}

type Direcao = "up" | "down" | "left" | "right" | "scale" | "blur";

/* ── Bloco que aparece ao entrar na tela ── */
export function Reveal({
  children,
  className,
  direcao = "up",
  atraso = 0,
  as,
  style,
}: {
  children: ReactNode;
  className?: string | undefined;
  direcao?: Direcao | undefined;
  /** em segundos */
  atraso?: number | undefined;
  as?: ElementType | undefined;
  style?: CSSProperties | undefined;
}) {
  const Tag = (as ?? "div") as ElementType;
  const { ref, visivel } = useEmTela<HTMLElement>();
  return (
    <Tag
      ref={ref}
      className={cn("reveal", className)}
      data-dir={direcao}
      data-visible={visivel ? "true" : "false"}
      style={{ transitionDelay: `${atraso}s`, ...style }}
    >
      {children}
    </Tag>
  );
}

/* ── Palavras que sobem de dentro de uma máscara ── */
export function MaskWords({
  texto,
  className,
  atraso = 0,
  intervalo = 0.06,
}: {
  texto: string;
  className?: string | undefined;
  atraso?: number | undefined;
  intervalo?: number | undefined;
}) {
  const palavras = texto.split(" ");
  return (
    <span className={className} aria-label={texto}>
      {palavras.map((palavra, i) => (
        <span key={`${palavra}-${i}`} aria-hidden className="mask-word">
          <span style={{ animationDelay: `${atraso + i * intervalo}s` }}>
            {palavra}
            {i < palavras.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

/* ── Bolhas de sabão subindo ── */
export function Bubbles({
  quantidade = 16,
  className,
}: {
  quantidade?: number | undefined;
  className?: string | undefined;
}) {
  const bolhas = useMemo(
    () =>
      Array.from({ length: quantidade }, (_, i) => {
        // pseudo-aleatório determinístico (igual no SSR e no cliente)
        const r = (n: number) => {
          const s = Math.sin(i * 9301 + n * 49297) * 233280;
          return s - Math.floor(s);
        };
        return {
          left: r(1) * 100,
          tamanho: 8 + r(2) * 38,
          duracao: 9 + r(3) * 10,
          atraso: r(4) * -18,
          deriva: (r(5) - 0.5) * 80,
        };
      }),
    [quantidade],
  );

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 z-[2] overflow-hidden", className)}
    >
      {bolhas.map((b, i) => (
        <span
          key={i}
          className="bubble"
          style={
            {
              left: `${b.left}%`,
              width: b.tamanho,
              height: b.tamanho,
              "--dur": `${b.duracao}s`,
              "--delay": `${b.atraso}s`,
              "--drift": `${b.deriva}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ── Tambor de máquina girando (anel tracejado + porta) ── */
export function DrumRing({ className }: { className?: string | undefined }) {
  return (
    <div aria-hidden className={cn("pointer-events-none", className)}>
      <svg viewBox="0 0 400 400" className="spin-slow absolute inset-0 h-full w-full">
        <circle
          cx="200"
          cy="200"
          r="190"
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="1.5"
        />
        <circle
          cx="200"
          cy="200"
          r="170"
          fill="none"
          stroke="rgba(225,124,76,0.35)"
          strokeWidth="3"
          strokeDasharray="2 16"
          strokeLinecap="round"
        />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x="194"
            y="22"
            width="12"
            height="34"
            rx="6"
            fill="rgba(255,255,255,0.12)"
            transform={`rotate(${i * 120} 200 200)`}
          />
        ))}
      </svg>
      <svg viewBox="0 0 400 400" className="spin-slow-reverse absolute inset-0 h-full w-full">
        <circle
          cx="200"
          cy="200"
          r="120"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="18"
        />
        <circle
          cx="200"
          cy="200"
          r="120"
          fill="none"
          stroke="rgba(225,124,76,0.5)"
          strokeWidth="2"
          strokeDasharray="60 320"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/* ── Manchas de luz terracota/dourado flutuando ── */
export function GlowOrbs({ className }: { className?: string | undefined }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="float-slow absolute bottom-[-6rem] left-1/4">
        <div className="pulse-soft h-96 w-96 rounded-full bg-lavoura-terracotta/20 blur-[120px]" />
      </div>
      <div
        className="float-slow absolute top-[10%] right-[-4rem]"
        style={{ animationDelay: "-3s" }}
      >
        <div className="h-64 w-64 rounded-full bg-lavoura-gold/15 blur-[100px]" />
      </div>
      <div className="float-slow absolute top-1/2 left-[-3rem]" style={{ animationDelay: "-5s" }}>
        <div className="h-48 w-48 rounded-full bg-lavoura-terracotta/10 blur-[80px]" />
      </div>
    </div>
  );
}

/* ── Fundo escuro completo do site: degradê + manchas + grão + bolhas + tambor ── */
export function FundoLavoura({
  bolhas = 14,
  tambor = true,
  className,
}: {
  bolhas?: number | undefined;
  tambor?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <div aria-hidden className={cn("grain hero-bg absolute inset-0 overflow-hidden", className)}>
      <div className="hero-pattern absolute inset-0" />
      <GlowOrbs />
      {bolhas > 0 ? <Bubbles quantidade={bolhas} /> : null}
      {tambor ? (
        <DrumRing className="absolute -top-40 -right-40 z-[1] h-[30rem] w-[30rem] opacity-70 sm:h-[40rem] sm:w-[40rem]" />
      ) : null}
    </div>
  );
}

/* ── Número que conta até o valor quando aparece ── */
export function Contador({
  valor,
  formatar = (n) => String(Math.round(n)),
  duracao = 1.4,
  className,
}: {
  valor: number;
  formatar?: ((n: number) => string) | undefined;
  duracao?: number | undefined;
  className?: string | undefined;
}) {
  const { ref, visivel } = useEmTela<HTMLSpanElement>({ limiar: 0.4 });
  const [atual, setAtual] = useState(0);
  const anterior = useRef(0);

  useEffect(() => {
    if (!visivel) return;
    const de = anterior.current;
    const ate = valor;
    if (de === ate) {
      setAtual(ate);
      return;
    }
    let raf = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / (duracao * 1000));
      const suave = 1 - Math.pow(1 - t, 4);
      setAtual(de + (ate - de) * suave);
      if (t < 1) raf = requestAnimationFrame(passo);
      else anterior.current = ate;
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [visivel, valor, duracao]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {formatar(atual)}
    </span>
  );
}

/* ── Elemento que segue levemente o mouse (botão magnético do site) ── */
export function Magnetico({
  children,
  className,
  forca = 0.25,
}: {
  children: ReactNode;
  className?: string | undefined;
  forca?: number | undefined;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [desloc, setDesloc] = useState({ x: 0, y: 0 });
  return (
    <div
      ref={ref}
      className={cn("inline-block transition-transform duration-300 ease-out", className)}
      style={{ transform: `translate3d(${desloc.x}px, ${desloc.y}px, 0)` }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setDesloc({
          x: (e.clientX - (r.left + r.width / 2)) * forca,
          y: (e.clientY - (r.top + r.height / 2)) * forca,
        });
      }}
      onMouseLeave={() => setDesloc({ x: 0, y: 0 })}
    >
      {children}
    </div>
  );
}

/* ── Barra de progresso de rolagem no topo ── */
export function ScrollProgress() {
  const [progresso, setProgresso] = useState(0);
  useEffect(() => {
    let raf = 0;
    const atualizar = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgresso(max > 0 ? window.scrollY / max : 0);
      });
    };
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", atualizar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", atualizar);
      window.removeEventListener("resize", atualizar);
    };
  }, []);
  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-1 origin-left"
      style={{
        transform: `scaleX(${progresso})`,
        background: "linear-gradient(90deg, #e17c4c, #5cb5e6)",
      }}
    />
  );
}

/* ── Check desenhando sozinho (confirmações) ── */
export function CheckAnimado({ className }: { className?: string | undefined }) {
  return (
    <div className={cn("relative grid place-items-center", className)}>
      <span className="pulse-soft absolute inset-0 rounded-full bg-lavoura-terracotta/20 blur-xl" />
      <svg viewBox="0 0 52 52" className="relative h-full w-full">
        <circle
          cx="26"
          cy="26"
          r="24"
          fill="none"
          stroke="#e17c4c"
          strokeWidth="2.5"
          pathLength={1}
          className="draw-path"
        />
        <path
          d="M15 27 l7 7 l15 -16"
          fill="none"
          stroke="#e17c4c"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="draw-path"
          style={{ animationDelay: "0.5s" }}
        />
      </svg>
    </div>
  );
}

/* ── Sublinhado ondulado que se desenha (usado sob palavras em destaque) ── */
export function Onda({
  className,
  atraso = 0.8,
}: {
  className?: string | undefined;
  atraso?: number | undefined;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      className={cn("absolute -bottom-2 left-0 h-3 w-full text-lavoura-terracotta/40", className)}
    >
      <path
        d="M0,8 Q50,0 100,8 T200,8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
        className="draw-path"
        style={{ animationDelay: `${atraso}s` }}
      />
    </svg>
  );
}

/* ── Faixa infinita de conteúdo ── */
export function Marquee({
  children,
  duracao = 30,
  reverso = false,
  className,
}: {
  children: ReactNode;
  duracao?: number | undefined;
  reverso?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={cn("marquee overflow-hidden", className)}>
      <div
        className="marquee-track"
        data-reverse={reverso ? "true" : "false"}
        style={{ "--marquee-dur": `${duracao}s` } as CSSProperties}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div aria-hidden className="flex shrink-0 items-center">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ── Onda separando seções (escuro → claro) ── */
export function OndaDivisoria({ className }: { className?: string | undefined }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 -bottom-px z-[3] leading-[0]",
        className,
      )}
    >
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="block h-[50px] w-full sm:h-[70px]"
      >
        <path
          d="M0,48 C240,88 480,8 720,32 C960,56 1200,80 1440,40 L1440,80 L0,80 Z"
          fill="var(--background)"
        />
      </svg>
    </div>
  );
}

/* ── Vídeo que só toca enquanto está na tela (economiza dados no celular) ── */
export function VideoNaTela({
  src,
  poster,
  className,
  mudo = true,
}: {
  src: string;
  poster?: string | undefined;
  className?: string | undefined;
  mudo?: boolean | undefined;
}) {
  const { ref, visivel } = useEmTela<HTMLVideoElement>({ uma_vez: false, limiar: 0.25 });
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (visivel) void v.play().catch(() => {});
    else v.pause();
  }, [visivel, ref]);
  useEffect(() => {
    if (ref.current) ref.current.muted = mudo;
  }, [mudo, ref]);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted={mudo}
      loop
      playsInline
      preload="metadata"
      className={className}
    />
  );
}

/* ── Parallax: desloca o conteúdo conforme a rolagem (velocidade ±) ── */
export function Parallax({
  children,
  velocidade = 0.1,
  limite = 36,
  className,
}: {
  children: ReactNode;
  velocidade?: number | undefined;
  /** deslocamento máximo, em px */
  limite?: number | undefined;
  className?: string | undefined;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [y, setY] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const atualizar = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const centro = r.top + r.height / 2 - window.innerHeight / 2;
        // limita o deslocamento para o elemento nunca sair do lugar
        setY(Math.max(-limite, Math.min(limite, -centro * velocidade)));
      });
    };
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", atualizar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", atualizar);
      window.removeEventListener("resize", atualizar);
    };
  }, [velocidade, limite]);
  return (
    <div ref={ref} className={className}>
      <div style={{ transform: `translate3d(0, ${y.toFixed(1)}px, 0)`, willChange: "transform" }}>
        {children}
      </div>
    </div>
  );
}
