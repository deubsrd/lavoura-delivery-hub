-- Estoque: novas categorias (Delivery, Lavagem, Máquina de café; "geladeira" passa a ser "Para vender")
-- e novas unidades de medida. Fica em migration própria porque valor novo de enum
-- só pode ser usado depois que a transação que o criou termina.
ALTER TYPE public.categoria_item ADD VALUE IF NOT EXISTS 'delivery';
ALTER TYPE public.categoria_item ADD VALUE IF NOT EXISTS 'lavagem';
ALTER TYPE public.categoria_item ADD VALUE IF NOT EXISTS 'cafe';
ALTER TYPE public.unidade_medida_item ADD VALUE IF NOT EXISTS 'rolo';
ALTER TYPE public.unidade_medida_item ADD VALUE IF NOT EXISTS 'galao';
ALTER TYPE public.unidade_medida_item ADD VALUE IF NOT EXISTS 'caixa';
