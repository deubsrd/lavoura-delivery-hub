-- Pedido de balcão / pedido manual sem CPF: o cliente que não informa o CPF
-- é cadastrado só com nome e telefone (cpf = null).
-- O UNIQUE (unidade_id, cpf) continua valendo para quem tem CPF e aceita
-- vários clientes com cpf nulo. O CHECK impede string vazia ou CPF fora do
-- formato (11 dígitos), para que dois clientes "sem CPF" nunca colidam.
ALTER TABLE public.clientes ALTER COLUMN cpf DROP NOT NULL;

ALTER TABLE public.clientes
  ADD CONSTRAINT clientes_cpf_formato_chk CHECK (cpf IS NULL OR cpf ~ '^[0-9]{11}$');

-- Busca de cliente sem CPF por telefone (reaproveita o cadastro de quem volta).
CREATE INDEX IF NOT EXISTS idx_clientes_unidade_telefone_sem_cpf
  ON public.clientes (unidade_id, telefone)
  WHERE cpf IS NULL;
