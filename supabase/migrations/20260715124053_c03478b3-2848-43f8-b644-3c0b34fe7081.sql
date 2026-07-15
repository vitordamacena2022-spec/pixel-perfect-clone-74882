ALTER TABLE public.empresas ADD COLUMN IF NOT EXISTS setores jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.funcionarios ADD COLUMN IF NOT EXISTS salario numeric;
ALTER TABLE public.fichas ADD COLUMN IF NOT EXISTS setor text;