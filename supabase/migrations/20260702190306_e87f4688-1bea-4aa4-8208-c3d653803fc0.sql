
-- EMPRESAS
CREATE TABLE public.empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  cidade text NOT NULL DEFAULT '',
  uf text NOT NULL DEFAULT 'MT',
  j_sem numeric NOT NULL DEFAULT 8,
  j_sex numeric NOT NULL DEFAULT 8,
  j_sab numeric NOT NULL DEFAULT 4,
  tol integer NOT NULL DEFAULT 10,
  corpus boolean NOT NULL DEFAULT true,
  carnaval boolean NOT NULL DEFAULT false,
  feriados_extras jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresas TO authenticated;
GRANT ALL ON public.empresas TO service_role;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Autenticados podem ler empresas" ON public.empresas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Autenticados podem inserir empresas" ON public.empresas FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Autenticados podem editar empresas" ON public.empresas FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Autenticados podem excluir empresas" ON public.empresas FOR DELETE TO authenticated USING (true);

-- FUNCIONARIOS
CREATE TABLE public.funcionarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  j_sem numeric NOT NULL DEFAULT 8,
  j_sex numeric NOT NULL DEFAULT 8,
  j_sab numeric NOT NULL DEFAULT 4,
  tol integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.funcionarios(empresa_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.funcionarios TO authenticated;
GRANT ALL ON public.funcionarios TO service_role;
ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Autenticados podem ler funcionarios" ON public.funcionarios FOR SELECT TO authenticated USING (true);
CREATE POLICY "Autenticados podem inserir funcionarios" ON public.funcionarios FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Autenticados podem editar funcionarios" ON public.funcionarios FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Autenticados podem excluir funcionarios" ON public.funcionarios FOR DELETE TO authenticated USING (true);

-- FICHAS
CREATE TABLE public.fichas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE SET NULL,
  funcionario_nome text NOT NULL,
  mes integer NOT NULL CHECK (mes BETWEEN 1 AND 12),
  ano integer NOT NULL,
  jornada jsonb NOT NULL DEFAULT '{}'::jsonb,
  dias jsonb NOT NULL DEFAULT '{}'::jsonb,
  obs jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'rascunho',
  fechada_em timestamptz,
  totais jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.fichas(empresa_id);
CREATE INDEX ON public.fichas(funcionario_id);
CREATE UNIQUE INDEX fichas_unique_periodo ON public.fichas(empresa_id, funcionario_id, mes, ano) WHERE funcionario_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichas TO authenticated;
GRANT ALL ON public.fichas TO service_role;
ALTER TABLE public.fichas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Autenticados podem ler fichas" ON public.fichas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Autenticados podem inserir fichas" ON public.fichas FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Autenticados podem editar fichas" ON public.fichas FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Autenticados podem excluir fichas" ON public.fichas FOR DELETE TO authenticated USING (true);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER tg_empresas_upd BEFORE UPDATE ON public.empresas FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
CREATE TRIGGER tg_funcionarios_upd BEFORE UPDATE ON public.funcionarios FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
CREATE TRIGGER tg_fichas_upd BEFORE UPDATE ON public.fichas FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

-- SEED Lucky Star
DO $$
DECLARE emp_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.empresas WHERE lower(nome) = 'lucky star') THEN
    INSERT INTO public.empresas (nome, cidade, uf, j_sem, j_sex, j_sab, tol, corpus, carnaval)
    VALUES ('Lucky Star', '', 'MT', 8, 8, 4, 10, true, false) RETURNING id INTO emp_id;
    INSERT INTO public.funcionarios (empresa_id, nome, j_sem, j_sex, j_sab, tol) VALUES
      (emp_id, 'Ademilson Martins', 9, 8, 0, 10),
      (emp_id, 'Elian Haschel', 9, 8, 0, 10),
      (emp_id, 'Estela Martins', 8, 8, 4, 10),
      (emp_id, 'Luzineide', 8, 8, 4, 10);
  END IF;
END $$;
