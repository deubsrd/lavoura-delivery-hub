-- Solicitações de acesso ao painel do delivery.
-- Quem entra pelo Google (ou cria conta por e-mail) e ainda não é atendente
-- de nenhuma unidade registra aqui um pedido de acesso; o administrador da
-- rede aprova (escolhendo unidade e papel) ou recusa pela tela /acessos.
-- Só o servidor (service role) lê e escreve nesta tabela: RLS ligado e
-- nenhuma policy para anon/authenticated.
CREATE TABLE IF NOT EXISTS public.delivery_solicitacoes_acesso (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  nome text NOT NULL DEFAULT '',
  unidade_id uuid,
  status text NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'aprovado', 'recusado')),
  criado_em timestamptz NOT NULL DEFAULT now(),
  decidido_em timestamptz,
  decidido_por text
);

CREATE INDEX IF NOT EXISTS delivery_solicitacoes_acesso_status_idx
  ON public.delivery_solicitacoes_acesso (status, criado_em DESC);

ALTER TABLE public.delivery_solicitacoes_acesso ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.delivery_solicitacoes_acesso FROM anon, authenticated;
GRANT ALL ON public.delivery_solicitacoes_acesso TO service_role;
