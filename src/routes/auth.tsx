import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { validarCodigoConvite } from "@/lib/atendentes.functions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { TelaAcesso } from "@/components/tela-acesso";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso da equipe — Lavoura" },
      {
        name: "description",
        content:
          "Entre com seu e-mail e senha para gerenciar a fila de pedidos da sua unidade Lavoura.",
      },
      { property: "og:title", content: "Acesso da equipe — Lavoura" },
      { property: "og:description", content: "Área interna das atendentes da rede Lavoura." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
  errorComponent: () => (
    <main className="flex min-h-screen items-center justify-center px-5 text-center">
      <p className="text-sm text-muted-foreground">
        Não conseguimos carregar a tela de acesso. Tente novamente.
      </p>
    </main>
  ),
});

function AuthPage() {
  const navigate = useNavigate();
  const validarConvite = useServerFn(validarCodigoConvite);
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [codigoConvite, setCodigoConvite] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [carregandoGoogle, setCarregandoGoogle] = useState(false);
  const [avisoEmail, setAvisoEmail] = useState(false);

  const [recuperando, setRecuperando] = useState(false);
  const [emailRecuperacao, setEmailRecuperacao] = useState("");
  const [linkRecuperacaoEnviado, setLinkRecuperacaoEnviado] = useState(false);
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setCarregando(true);

    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      setCarregando(false);
      if (error) {
        toast.error("E-mail ou senha incorretos.");
        return;
      }
      navigate({ to: "/painel", replace: true });
      return;
    }

    const codigo = codigoConvite.trim();
    if (!codigo) {
      setCarregando(false);
      toast.error("Informe o código de convite da sua unidade.");
      return;
    }

    try {
      const valido = await validarConvite({ data: { codigo } });
      if (!valido) {
        setCarregando(false);
        toast.error(
          "Código de convite inválido. Confira o código com o responsável da sua unidade.",
        );
        return;
      }
    } catch {
      setCarregando(false);
      toast.error("Não foi possível validar o código de convite agora.");
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: {
        emailRedirectTo: window.location.origin + "/painel",
        data: { nome, codigo_convite: codigo },
      },
    });
    setCarregando(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) {
      setAvisoEmail(true);
      return;
    }
    navigate({ to: "/painel", replace: true });
  }

  async function onSubmitRecuperacao(event: React.FormEvent) {
    event.preventDefault();
    setEnviandoRecuperacao(true);
    const { error } = await supabase.auth.resetPasswordForEmail(emailRecuperacao, {
      redirectTo: window.location.origin + "/redefinir-senha",
    });
    setEnviandoRecuperacao(false);
    if (error) {
      toast.error("Não foi possível enviar o link de recuperação agora. Tente novamente.");
      return;
    }
    setLinkRecuperacaoEnviado(true);
  }

  async function entrarComGoogle() {
    setCarregandoGoogle(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      },
    });

    if (error) {
      setCarregandoGoogle(false);
      toast.error("Não foi possível entrar com o Google agora. Tente novamente.");
    }
  }

  if (recuperando) {
    return (
      <TelaAcesso>
        <img
          src="/lavoura-logo-verde.svg"
          alt="Lavoura Lavanderia Autosserviço"
          className="h-9 w-auto lg:h-8"
        />
        <h1 className="mt-5 text-3xl">Recuperar senha</h1>

        {linkRecuperacaoEnviado ? (
          <p className="enter-up mt-6 rounded-xl border border-lavoura-terracotta/20 bg-lavoura-terracotta/5 p-4 text-sm">
            Se esse e-mail tiver uma conta cadastrada, enviamos um link para redefinir a senha.
            Confira sua caixa de entrada (e o spam).
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Informe seu e-mail para receber um link de redefinição de senha.
            </p>
            <form onSubmit={onSubmitRecuperacao} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input
                  type="email"
                  value={emailRecuperacao}
                  onChange={(e) => setEmailRecuperacao(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={enviandoRecuperacao}
                variant="lavoura"
                className="h-12 w-full text-[15px]"
              >
                {enviandoRecuperacao ? <Loader2 className="size-4 animate-spin" /> : null}
                Enviar link de recuperação
              </Button>
            </form>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setRecuperando(false);
            setLinkRecuperacaoEnviado(false);
            setEmailRecuperacao("");
          }}
          className="mt-6 block w-full text-center text-xs text-muted-foreground transition hover:text-foreground"
        >
          Voltar para o acesso
        </button>
      </TelaAcesso>
    );
  }

  return (
    <TelaAcesso>
      <img
        src="/lavoura-logo-verde.svg"
        alt="Lavoura Lavanderia Autosserviço"
        className="h-9 w-auto lg:h-8"
      />
      <h1 className="mt-5 text-3xl">Painel da unidade</h1>
      <p className="mt-1 text-sm text-muted-foreground">Acesso restrito à equipe.</p>

      {avisoEmail ? (
        <p className="enter-up mt-6 rounded-xl border border-lavoura-terracotta/20 bg-lavoura-terracotta/5 p-4 text-sm">
          Enviamos um e-mail de confirmação. Confirme o endereço para acessar o painel.
        </p>
      ) : (
        <>
          <div className="relative mt-6 grid grid-cols-2 rounded-xl bg-secondary p-1">
            <span
              aria-hidden
              className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-card transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: modo === "entrar" ? "translateX(0)" : "translateX(100%)" }}
            />
            {(["entrar", "cadastrar"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModo(m)}
                className={`relative z-10 rounded-lg py-2 text-sm transition-colors duration-300 ${
                  modo === m
                    ? "font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m === "entrar" ? "Entrar" : "Criar acesso"}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            {modo === "cadastrar" ? (
              <div className="enter-up space-y-4">
                <div className="space-y-1.5">
                  <Label>Seu nome</Label>
                  <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Código de convite</Label>
                  <Input
                    value={codigoConvite}
                    onChange={(e) => setCodigoConvite(e.target.value.toUpperCase())}
                    placeholder="Recebido da sua unidade"
                    autoCapitalize="characters"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Peça o código à responsável da sua unidade Lavoura.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label>E-mail</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Senha</Label>
              <Input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
              {modo === "entrar" ? (
                <button
                  type="button"
                  onClick={() => {
                    setRecuperando(true);
                    setEmailRecuperacao(email);
                  }}
                  className="link-underline text-xs text-muted-foreground transition hover:text-foreground"
                >
                  Esqueci minha senha
                </button>
              ) : null}
            </div>
            <Button
              type="submit"
              disabled={carregando}
              variant="lavoura"
              className="h-12 w-full text-[15px]"
            >
              {carregando ? <Loader2 className="size-4 animate-spin" /> : null}
              {modo === "entrar" ? "Entrar" : "Criar acesso"}
            </Button>
          </form>

          {modo === "entrar" ? (
            <div className="mt-5">
              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">ou</span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={carregandoGoogle || carregando}
                onClick={entrarComGoogle}
                className="mt-5 h-11 w-full"
              >
                {carregandoGoogle ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <span className="grid size-5 place-items-center rounded-full border border-border text-xs font-bold text-lavoura-terracotta">
                    G
                  </span>
                )}
                Entrar com Google
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Link
        to="/"
        className="mt-6 block text-center text-xs text-muted-foreground transition hover:text-foreground"
      >
        Voltar ao site
      </Link>
    </TelaAcesso>
  );
}
