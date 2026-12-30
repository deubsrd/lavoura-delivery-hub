-- Lista de compras do estoque: cada compra registrada (onde, quanto e por qual preço).
CREATE TABLE IF NOT EXISTS public.compras_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES public.delivery_unidades(id) ON DELETE RESTRICT,
  item_id uuid NOT NULL REFERENCES public.itens(id) ON DELETE CASCADE,
  data date NOT NULL,
  quantidade numeric NOT NULL CHECK (quantidade > 0),
  preco_unitario numeric CHECK (preco_unitario IS NULL OR preco_unitario >= 0),
  local text CHECK (local IS NULL OR length(local) <= 120),
  usuario_id uuid REFERENCES public.atendentes(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS compras_estoque_unidade_data ON public.compras_estoque (unidade_id, data DESC);
CREATE INDEX IF NOT EXISTS compras_estoque_item ON public.compras_estoque (item_id, data DESC);

GRANT SELECT, INSERT, DELETE ON public.compras_estoque TO authenticated;
GRANT ALL ON public.compras_estoque TO service_role;
ALTER TABLE public.compras_estoque ENABLE ROW LEVEL SECURITY;

-- Qualquer atendente da unidade vê e registra compras da própria unidade
-- (e só de itens dela); desfazer também é da própria unidade.
CREATE POLICY "compras_select_unidade" ON public.compras_estoque FOR SELECT TO authenticated
  USING (unidade_id = public.minha_unidade_id());
CREATE POLICY "compras_insert_unidade" ON public.compras_estoque FOR INSERT TO authenticated
  WITH CHECK (
    unidade_id = public.minha_unidade_id()
    AND EXISTS (SELECT 1 FROM public.itens i WHERE i.id = item_id AND i.unidade_id = public.minha_unidade_id())
  );
CREATE POLICY "compras_delete_unidade" ON public.compras_estoque FOR DELETE TO authenticated
  USING (unidade_id = public.minha_unidade_id());
