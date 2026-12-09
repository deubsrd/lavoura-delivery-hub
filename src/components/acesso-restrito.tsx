import { Lock } from "lucide-react";

export function AcessoRestrito() {
  return (
    <main className="mx-auto mt-16 max-w-md px-5 text-center">
      <span className="organic-blob enter-scale mx-auto grid size-16 place-items-center bg-lavoura-sand">
        <Lock className="size-7 text-lavoura-terracotta" />
      </span>
      <h1 className="enter-up mt-5 text-3xl" style={{ animationDelay: "0.1s" }}>
        Acesso restrito
      </h1>
      <p className="enter-up mt-2 text-sm text-muted-foreground" style={{ animationDelay: "0.2s" }}>
        Só administradores da unidade podem acessar esta página.
      </p>
    </main>
  );
}
