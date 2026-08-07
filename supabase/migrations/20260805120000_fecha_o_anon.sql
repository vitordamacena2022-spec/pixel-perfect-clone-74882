-- Fecha o acesso anônimo às tabelas de dados.
--
-- ⚠️  RODE O DIAGNÓSTICO ANTES. Este script só é necessário se a consulta de
--     pg_policies devolver linhas com o papel `anon`, ou se alguma tabela
--     estiver com RLS desligado.
--
-- Contexto: a migration 20260702191258 abriu `anon` "temporariamente, enquanto
-- o login está desativado" — quatro GRANTs e doze policies `USING (true)` em
-- empresas, funcionarios e fichas. A migration de endurecimento (20260717171511)
-- trocou as policies de `authenticated`, mas nunca tocou nas de `anon`.
--
-- Se elas sobreviveram, quem NÃO faz login tem mais poder do que quem faz: a
-- chave publicável está no bundle do navegador, e com ela daria para ler
-- salários e apagar fichas sem sessão nenhuma.
--
-- Nada aqui afeta quem usa o sistema: o app autentica antes de tocar no banco.
-- `anon` só é usado para o próprio fluxo de login, que não passa por estas
-- tabelas.
--
-- Re-executável: DROP POLICY IF EXISTS e REVOKE não falham se já não houver o
-- que remover.

-- 1. As doze policies "Anon dev", pelo nome exato com que nasceram.
DROP POLICY IF EXISTS "Anon dev ler empresas"        ON public.empresas;
DROP POLICY IF EXISTS "Anon dev inserir empresas"    ON public.empresas;
DROP POLICY IF EXISTS "Anon dev editar empresas"     ON public.empresas;
DROP POLICY IF EXISTS "Anon dev excluir empresas"    ON public.empresas;

DROP POLICY IF EXISTS "Anon dev ler funcionarios"     ON public.funcionarios;
DROP POLICY IF EXISTS "Anon dev inserir funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Anon dev editar funcionarios"  ON public.funcionarios;
DROP POLICY IF EXISTS "Anon dev excluir funcionarios" ON public.funcionarios;

DROP POLICY IF EXISTS "Anon dev ler fichas"     ON public.fichas;
DROP POLICY IF EXISTS "Anon dev inserir fichas" ON public.fichas;
DROP POLICY IF EXISTS "Anon dev editar fichas"  ON public.fichas;
DROP POLICY IF EXISTS "Anon dev excluir fichas" ON public.fichas;

-- 2. Os privilégios de tabela. O padrão do Supabase concede tudo a `anon` no
--    schema public; com RLS ligado e sem policy isso não vaza, mas não há
--    motivo para manter a porta destrancada.
REVOKE ALL ON public.empresas         FROM anon;
REVOKE ALL ON public.funcionarios     FROM anon;
REVOKE ALL ON public.fichas           FROM anon;
REVOKE ALL ON public.perfis           FROM anon;
REVOKE ALL ON public.permissoes       FROM anon;
REVOKE ALL ON public.rubricas         FROM anon;
REVOKE ALL ON public.filtros_arquivos FROM anon;
REVOKE ALL ON public.grupos           FROM anon;

-- 3. Impede que a próxima tabela criada nasça aberta.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;

-- 4. RLS ligado em tudo. Sem RLS, o GRANT sozinho já dá acesso total — é o
--    caso das tabelas criadas pelo painel, que não vêm com RLS por padrão.
ALTER TABLE public.empresas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funcionarios     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fichas           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfis           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissoes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rubricas         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.filtros_arquivos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grupos           ENABLE ROW LEVEL SECURITY;

-- CONFIRA DEPOIS: as duas consultas do diagnóstico têm de voltar vazias para
-- `anon`, e `relrowsecurity` tem de ser `true` em todas as tabelas.
