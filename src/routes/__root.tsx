import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { FundoLavoura, MaskWords } from "@/components/motion";

function TelaAviso({
  codigo,
  titulo,
  texto,
  acoes,
}: {
  codigo?: string | undefined;
  titulo: string;
  texto: string;
  acoes: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 text-primary-foreground">
      <FundoLavoura bolhas={12} />
      <div className="relative z-10 max-w-md text-center">
        <img
          src="/lavoura-logo-branco.svg"
          alt="Lavoura Lavanderia Autosserviço"
          className="enter-up mx-auto h-10 w-auto"
        />
        {codigo ? (
          <p
            className="ttl enter-scale mt-8 text-8xl leading-none sm:text-9xl"
            style={{ animationDelay: "0.1s" }}
          >
            <span className="imp">{codigo}</span>
          </p>
        ) : null}
        <h1 className="ttl mt-6 text-[clamp(28px,7vw,42px)]">
          <span className="tarja">
            <MaskWords texto={titulo} atraso={0.2} />
          </span>
        </h1>
        <p
          className="enter-up mt-3 text-sm text-primary-foreground/70"
          style={{ animationDelay: "0.45s" }}
        >
          {texto}
        </p>
        <div
          className="enter-up mt-8 flex flex-wrap justify-center gap-3"
          style={{ animationDelay: "0.6s" }}
        >
          {acoes}
        </div>
      </div>
    </main>
  );
}

function NotFoundComponent() {
  return (
    <TelaAviso
      codigo="404"
      titulo="Página não encontrada"
      texto="O endereço que você abriu não existe ou foi movido."
      acoes={
        <Link to="/" className="btn-lavoura px-6 py-3 text-sm">
          Voltar ao início
        </Link>
      }
    />
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <TelaAviso
      titulo="Essa página não carregou"
      texto="Algo deu errado do nosso lado. Tente de novo ou volte ao início."
      acoes={
        <>
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-lavoura px-6 py-3 text-sm"
          >
            Tentar de novo
          </button>
          <a href="/" className="bridge">
            Voltar ao início
          </a>
        </>
      }
    />
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#1a2420" },
      { title: "Lavoura — Lavanderia autosserviço com busca e entrega" },
      {
        name: "description",
        content:
          "Peça a busca e entrega das suas roupas na Lavoura. Formulário rápido, prazo transparente e acompanhamento do pedido pela unidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "preload",
        href: "/fonts/nunito-900.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/nunito-600.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
