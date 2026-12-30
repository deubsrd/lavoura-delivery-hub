-- Contagem por embalagem fechada: sacos de lixo e copos voltam a ser contados em pacotes.
UPDATE public.itens SET unidade_medida = 'pacote'
WHERE nome IN ('Saco de lixo de 60 litros', 'Saco de lixo de 40 litros', 'Copo de café');
