-- Temporário: permitir acesso anônimo enquanto o login está desativado
GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.funcionarios TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichas TO anon;

CREATE POLICY "Anon dev ler empresas" ON public.empresas FOR SELECT TO anon USING (true);
CREATE POLICY "Anon dev inserir empresas" ON public.empresas FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Anon dev editar empresas" ON public.empresas FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon dev excluir empresas" ON public.empresas FOR DELETE TO anon USING (true);

CREATE POLICY "Anon dev ler funcionarios" ON public.funcionarios FOR SELECT TO anon USING (true);
CREATE POLICY "Anon dev inserir funcionarios" ON public.funcionarios FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Anon dev editar funcionarios" ON public.funcionarios FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon dev excluir funcionarios" ON public.funcionarios FOR DELETE TO anon USING (true);

CREATE POLICY "Anon dev ler fichas" ON public.fichas FOR SELECT TO anon USING (true);
CREATE POLICY "Anon dev inserir fichas" ON public.fichas FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Anon dev editar fichas" ON public.fichas FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon dev excluir fichas" ON public.fichas FOR DELETE TO anon USING (true);