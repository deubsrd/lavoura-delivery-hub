-- Estoque: consumo por dia estimado (usado até existir histórico de contagem),
-- ordem de exibição e a lista padrão de itens da Lavoura na unidade Liberdade.
ALTER TABLE public.itens ADD COLUMN IF NOT EXISTS consumo_diario_estimado numeric
  CHECK (consumo_diario_estimado IS NULL OR consumo_diario_estimado >= 0);
ALTER TABLE public.itens ADD COLUMN IF NOT EXISTS ordem integer NOT NULL DEFAULT 0;

INSERT INTO public.itens (unidade_id, nome, categoria, unidade_medida, ordem)
SELECT d.id, v.nome, v.categoria::public.categoria_item, v.medida::public.unidade_medida_item, v.ordem
FROM public.delivery_unidades d
CROSS JOIN (VALUES
  ('Fita transparente', 'delivery', 'rolo', 1),
  ('Fita verde', 'delivery', 'rolo', 2),
  ('Adesivos', 'delivery', 'unidade', 3),
  ('Bombom', 'delivery', 'unidade', 4),
  ('Saco de entrega', 'delivery', 'unidade', 5),
  ('Saco de coleta', 'delivery', 'unidade', 6),
  ('Luva', 'delivery', 'unidade', 7),
  ('Cartão de mensagem com versículo', 'delivery', 'unidade', 8),
  ('Desinfetante Veja', 'limpeza', 'unidade', 9),
  ('Álcool', 'limpeza', 'litro', 10),
  ('Álcool em gel', 'limpeza', 'unidade', 11),
  ('Limpa-vidro', 'limpeza', 'unidade', 12),
  ('Pano de chão', 'limpeza', 'unidade', 13),
  ('Limpa-máquinas Mon Bijou', 'limpeza', 'unidade', 14),
  ('Saco de lixo de 60 litros', 'limpeza', 'pacote', 15),
  ('Saco de lixo de 40 litros', 'limpeza', 'pacote', 16),
  ('Papel toalha (área de fora)', 'limpeza', 'pacote', 17),
  ('Rolo de pano descartável', 'limpeza', 'rolo', 18),
  ('Refil do aromatizante', 'limpeza', 'unidade', 19),
  ('Galão de sabão de 20 litros', 'lavagem', 'galao', 20),
  ('Galão de amaciante de 20 litros', 'lavagem', 'galao', 21),
  ('Café', 'cafe', 'pacote', 22),
  ('Achocolatado', 'cafe', 'pacote', 23),
  ('Cappuccino', 'cafe', 'pacote', 24),
  ('Leite', 'cafe', 'pacote', 25),
  ('Copo de café', 'cafe', 'pacote', 26),
  ('Sachê de açúcar', 'cafe', 'unidade', 27),
  ('Mexedor', 'cafe', 'pacote', 28),
  ('Garrafão de água', 'cafe', 'unidade', 29),
  ('Água mineral', 'geladeira', 'unidade', 30),
  ('Água com gás', 'geladeira', 'unidade', 31),
  ('Coca-Cola original', 'geladeira', 'unidade', 32),
  ('Coca-Cola Zero', 'geladeira', 'unidade', 33),
  ('Sprite', 'geladeira', 'unidade', 34),
  ('Energético', 'geladeira', 'unidade', 35),
  ('Doritos', 'geladeira', 'unidade', 36),
  ('Cheetos', 'geladeira', 'unidade', 37),
  ('Chocolate', 'geladeira', 'unidade', 38)
) AS v(nome, categoria, medida, ordem)
WHERE NOT EXISTS (SELECT 1 FROM public.itens i WHERE i.unidade_id = d.id AND i.nome = v.nome);
