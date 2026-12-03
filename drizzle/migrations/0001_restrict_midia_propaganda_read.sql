DROP POLICY IF EXISTS midia_propaganda_leitura_publica ON storage.objects;
CREATE POLICY midia_propaganda_leitura_unidade ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'midia-propaganda' AND (storage.foldername(name))[1] = (private.minha_unidade_id())::text);