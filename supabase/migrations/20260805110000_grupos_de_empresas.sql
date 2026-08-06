-- Grupos de empresas.
--
-- "The Best" e "Passos" são do mesmo dono. Hoje o sistema não sabe disso: elas
-- aparecem soltas no Painel e no Fechamento, e quem cuida do grupo tem de
-- lembrar de cabeça quais empresas andam juntas.
--
-- ON DELETE SET NULL de propósito: apagar um grupo desfaz o agrupamento, nunca
-- apaga empresa. Empresa é dado de cliente; grupo é organização.

CREATE TABLE IF NOT EXISTS public.grupos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.empresas
  ADD COLUMN IF NOT EXISTS grupo_id uuid REFERENCES public.grupos(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS empresas_grupo_id_idx ON public.empresas (grupo_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.grupos TO authenticated;
GRANT ALL ON public.grupos TO service_role;
ALTER TABLE public.grupos ENABLE ROW LEVEL SECURITY;

-- Mesmo controle das outras tabelas do RH (migration 20260717171511).
DROP POLICY IF EXISTS "RH ler grupos" ON public.grupos;
CREATE POLICY "RH ler grupos" ON public.grupos FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH criar grupos" ON public.grupos;
CREATE POLICY "RH criar grupos" ON public.grupos FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH editar grupos" ON public.grupos;
CREATE POLICY "RH editar grupos" ON public.grupos FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), 'rh'))
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH excluir grupos" ON public.grupos;
CREATE POLICY "RH excluir grupos" ON public.grupos FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), 'rh'));

DROP TRIGGER IF EXISTS tg_grupos_upd ON public.grupos;
CREATE TRIGGER tg_grupos_upd BEFORE UPDATE ON public.grupos
  FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
