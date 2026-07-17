
-- 1) perfis
CREATE TABLE public.perfis (
  user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT '',
  admin_geral BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.perfis TO authenticated;
GRANT ALL ON public.perfis TO service_role;
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;

-- 2) permissoes
CREATE TABLE public.permissoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  modulo TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('admin_setor','editor','leitor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, modulo)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.permissoes TO authenticated;
GRANT ALL ON public.permissoes TO service_role;
ALTER TABLE public.permissoes ENABLE ROW LEVEL SECURITY;

-- 3) helpers (SECURITY DEFINER, sem recursão de RLS)
CREATE OR REPLACE FUNCTION public.is_admin_geral(_uid UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT admin_geral FROM public.perfis WHERE user_id = _uid), false);
$$;

CREATE OR REPLACE FUNCTION public.papel_no_modulo(_uid UUID, _modulo TEXT)
RETURNS TEXT
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT papel FROM public.permissoes WHERE user_id = _uid AND modulo = _modulo LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.tem_acesso_modulo(_uid UUID, _modulo TEXT)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_admin_geral(_uid)
      OR EXISTS (SELECT 1 FROM public.permissoes WHERE user_id = _uid AND modulo = _modulo);
$$;

CREATE OR REPLACE FUNCTION public.pode_editar_modulo(_uid UUID, _modulo TEXT)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_admin_geral(_uid)
      OR EXISTS (
        SELECT 1 FROM public.permissoes
         WHERE user_id = _uid AND modulo = _modulo AND papel IN ('editor','admin_setor')
      );
$$;

CREATE OR REPLACE FUNCTION public.pode_excluir_modulo(_uid UUID, _modulo TEXT)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_admin_geral(_uid)
      OR EXISTS (
        SELECT 1 FROM public.permissoes
         WHERE user_id = _uid AND modulo = _modulo AND papel = 'admin_setor'
      );
$$;

-- 4) RLS de perfis e permissoes
CREATE POLICY "Ler proprio perfil ou admin_geral ve todos" ON public.perfis
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral gerencia perfis" ON public.perfis
FOR INSERT TO authenticated
WITH CHECK (public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral atualiza perfis" ON public.perfis
FOR UPDATE TO authenticated
USING (public.is_admin_geral(auth.uid()))
WITH CHECK (public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral remove perfis" ON public.perfis
FOR DELETE TO authenticated
USING (public.is_admin_geral(auth.uid()));

CREATE POLICY "Ler proprias permissoes ou admin_geral" ON public.permissoes
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral cria permissoes" ON public.permissoes
FOR INSERT TO authenticated
WITH CHECK (public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral atualiza permissoes" ON public.permissoes
FOR UPDATE TO authenticated
USING (public.is_admin_geral(auth.uid()))
WITH CHECK (public.is_admin_geral(auth.uid()));

CREATE POLICY "Admin geral remove permissoes" ON public.permissoes
FOR DELETE TO authenticated
USING (public.is_admin_geral(auth.uid()));

-- 5) Trigger: cria perfil automaticamente no signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfis (user_id, nome, admin_geral)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    CASE WHEN NEW.email = 'vitor.damacena2022@gmail.com' THEN true ELSE false END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6) Backfill perfis para usuários existentes e garante vitor como admin geral
INSERT INTO public.perfis (user_id, nome, admin_geral)
SELECT u.id,
       COALESCE(u.raw_user_meta_data->>'nome', split_part(u.email, '@', 1)),
       CASE WHEN u.email = 'vitor.damacena2022@gmail.com' THEN true ELSE false END
  FROM auth.users u
ON CONFLICT (user_id) DO UPDATE
  SET admin_geral = CASE
    WHEN (SELECT email FROM auth.users WHERE id = public.perfis.user_id) = 'vitor.damacena2022@gmail.com'
      THEN true
    ELSE public.perfis.admin_geral
  END;

-- 7) Trigger updated_at
CREATE TRIGGER perfis_updated_at BEFORE UPDATE ON public.perfis
  FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
CREATE TRIGGER permissoes_updated_at BEFORE UPDATE ON public.permissoes
  FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

-- 8) Ajusta RLS de empresas / funcionarios / fichas para modulo 'rh'
-- Remove policies antigas (permissivas)
DROP POLICY IF EXISTS "Autenticados podem ler empresas" ON public.empresas;
DROP POLICY IF EXISTS "Autenticados podem inserir empresas" ON public.empresas;
DROP POLICY IF EXISTS "Autenticados podem editar empresas" ON public.empresas;
DROP POLICY IF EXISTS "Autenticados podem excluir empresas" ON public.empresas;

CREATE POLICY "RH ler empresas" ON public.empresas FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH criar empresas" ON public.empresas FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH editar empresas" ON public.empresas FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), 'rh'))
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH excluir empresas" ON public.empresas FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "Autenticados podem ler funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Autenticados podem inserir funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Autenticados podem editar funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Autenticados podem excluir funcionarios" ON public.funcionarios;

CREATE POLICY "RH ler funcionarios" ON public.funcionarios FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH criar funcionarios" ON public.funcionarios FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH editar funcionarios" ON public.funcionarios FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), 'rh'))
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH excluir funcionarios" ON public.funcionarios FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "Autenticados podem ler fichas" ON public.fichas;
DROP POLICY IF EXISTS "Autenticados podem inserir fichas" ON public.fichas;
DROP POLICY IF EXISTS "Autenticados podem editar fichas" ON public.fichas;
DROP POLICY IF EXISTS "Autenticados podem excluir fichas" ON public.fichas;

CREATE POLICY "RH ler fichas" ON public.fichas FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH criar fichas" ON public.fichas FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH editar fichas" ON public.fichas FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), 'rh'))
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));
CREATE POLICY "RH excluir fichas" ON public.fichas FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), 'rh'));

-- 9) Garante permissão 'admin_setor' em rh para o admin geral inicial
INSERT INTO public.permissoes (user_id, modulo, papel)
SELECT u.id, 'rh', 'admin_setor'
  FROM auth.users u
 WHERE u.email = 'vitor.damacena2022@gmail.com'
ON CONFLICT (user_id, modulo) DO UPDATE SET papel = EXCLUDED.papel;
