-- Estoque: unidade de medida de cada item como a Lavoura conta.
UPDATE public.itens SET unidade_medida = 'metro'   WHERE nome = 'Fita verde';
UPDATE public.itens SET unidade_medida = 'rolo'    WHERE nome = 'Fita transparente';
UPDATE public.itens SET unidade_medida = 'unidade', nome = 'Pano descartável' WHERE nome = 'Rolo de pano descartável';
UPDATE public.itens SET unidade_medida = 'unidade' WHERE nome IN ('Saco de lixo de 60 litros', 'Saco de lixo de 40 litros', 'Copo de café');
UPDATE public.itens SET unidade_medida = 'pacote'  WHERE nome IN ('Papel toalha (área de fora)', 'Café', 'Mexedor');
