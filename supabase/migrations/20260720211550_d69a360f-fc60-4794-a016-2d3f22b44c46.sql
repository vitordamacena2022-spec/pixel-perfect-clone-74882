
CREATE POLICY "Autenticados leem arquivos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'arquivos');
CREATE POLICY "Autenticados enviam arquivos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'arquivos');
CREATE POLICY "Autenticados atualizam arquivos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'arquivos') WITH CHECK (bucket_id = 'arquivos');
CREATE POLICY "Autenticados removem arquivos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'arquivos');
