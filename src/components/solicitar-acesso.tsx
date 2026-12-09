import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Hourglass, Loader2, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { solicitarAcesso, type MeuAcesso } from "@/lib/acessos.functions";
import { TelaAcesso } from "@/components/tela-acesso";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

/**
 * Mostrada no lugar do painel enquanto a pessoa logada não é atendente de
 * nenhuma unidade: pede o acesso (nome + unidade) e depois fica aguardando
 * a aprovação do administrador da rede.
 */
export function SolicitarAcesso({
  acesso,
  onAtualizar,
  atualizando,
  onSair,
}: {
  acesso: MeuAcesso;
  onAtualizar: () => void;
  atualizando: boolean;
  onSair: () => void;
}) {
  const solicitarFn = useServerFn(solicitarAcesso);
  const [nome, setNome] = useState(acesso.solicitacao?.nome || acesso.nomeSugerido);
  const [unidadeId, setUnidadeId] = useState(
    acesso.solicitacao?.unidade_id ?? (acesso.unidades.length === 1 ? acesso.unidades[0]!.id : ""),
  );

  const enviar = useMutation({
    mutationFn: () => solicitarFn({ data: { nome: nome.trim(), unidade_id: unidadeId } }),
    onSuccess: () => {
      toast.success("Solicitação enviada! Agora é só aguardar a aprovação.");
      onAtualizar();
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível enviar a solicitação."),
  });

  const pendente = acesso.solicitacao?.status === "pendente";
  const recusado = acesso.solicitacao?.status === "recusado";

  return (
    <TelaAcesso>
      <img
        src="/lavoura-logo-verde.svg"
        alt="Lavoura Lavanderia Autosserviço"
        className="h-8 w-auto"
      />

      {pendente ? (
        <div className="enter-up mt-6 text-center">
          <span className="relative mx-auto grid size-20 place-items-center">
            <span className="pulse-soft absolute inset-0 rounded-full bg-lavoura-terracotta/20" />
            <span className="relative grid size-16 place-items-center rounded-full border-[3px] border-white bg-lavoura-terracotta shadow-[0_5px_0_#b85f33]">
              <Hourglass className="wiggle size-7 text-white" />
            </span>
          </span>
          <h1 className="ttl mt-5 text-2xl">Aguardando aprovação</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Seu pedido de acesso foi enviado para o administrador da rede Lavoura. Assim que ele
            aprovar, o painel abre aqui.
          </p>
          <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">
            {acesso.email}
          </p>
          <Button
            variant="lavoura"
            onClick={onAtualizar}
            disabled={atualizando}
            className="mt-6 h-12 w-full"
          >
            {atualizando ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Verificar agora
          </Button>
        </div>
      ) : (
        <form
          className="enter-up mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!unidadeId) {
              toast.error("Escolha a unidade em que você trabalha.");
              return;
            }
            enviar.mutate();
          }}
        >
          <div>
            <h1 className="ttl text-2xl">Solicitar acesso</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Você entrou como <b className="text-foreground">{acesso.email}</b>. Informe seus dados
              para o administrador liberar o painel da sua unidade.
            </p>
          </div>

          {recusado ? (
            <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              Sua solicitação anterior não foi aprovada. Confira os dados e envie de novo, ou fale
              com o responsável da sua unidade.
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label>Seu nome</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} />
          </div>
          <div className="space-y-1.5">
            <Label>Unidade</Label>
            <select
              value={unidadeId}
              onChange={(e) => setUnidadeId(e.target.value)}
              required
              className="h-10 w-full cursor-pointer rounded-xl border-[1.5px] border-input bg-card px-3 text-sm transition hover:border-lavoura-terracotta/50 focus:border-lavoura-terracotta focus:ring-[3px] focus:ring-lavoura-terracotta/15 focus:outline-none"
            >
              <option value="" disabled>
                Escolha a unidade
              </option>
              {acesso.unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} · {u.cidade}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            variant="lavoura"
            disabled={enviar.isPending}
            className="h-12 w-full"
          >
            {enviar.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            Solicitar acesso
          </Button>
        </form>
      )}

      {acesso.adminDaRede ? (
        <Link
          to="/acessos"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-lavoura-terracotta/30 bg-lavoura-terracotta/5 px-3 py-2.5 text-sm font-bold text-lavoura-terracotta transition hover:bg-lavoura-terracotta/10"
        >
          <ShieldCheck className="size-4" /> Você é administrador da rede: abrir aprovações
        </Link>
      ) : null}

      <button
        type="button"
        onClick={onSair}
        className="mt-6 flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground"
      >
        <LogOut className="size-3.5" /> Sair e entrar com outra conta
      </button>
    </TelaAcesso>
  );
}
