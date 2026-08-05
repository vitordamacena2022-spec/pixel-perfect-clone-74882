-- Filtros de busca salvos, por painel.
--
-- A busca em Arquivos varre o acervo inteiro. Quem trabalha no RH procura quase
-- sempre dentro de "Recursos Humanos", e pagava o preço de varrer o resto a cada
-- pesquisa. Um filtro salvo por painel deixa o recorte pronto: escolhe uma vez,
-- e a busca já começa no lugar certo.
--
-- `modulo` é o mesmo vocabulário de `permissoes.modulo` ('rh', 'fiscal',
-- 'contabil', 'arquivos'). É ele que liga o filtro a quem vai usá-lo: a leitura
-- exige acesso ao módulo do filtro, então ninguém enxerga o recorte de um setor
-- a que não pertence.
--
-- Filtro é preferência de trabalho, não dado de cliente: apagar um não perde
-- nada além do atalho.

CREATE TABLE IF NOT EXISTS public.filtros_arquivos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  modulo text NOT NULL,
  -- Pasta onde a busca começa. Vazio = da raiz.
  pasta text NOT NULL DEFAULT '',
  tipo text NOT NULL DEFAULT 'todos' CHECK (tipo IN ('todos', 'folder', 'file')),
  -- Extensões separadas por vírgula, como já se digita na tela ("pdf, xlsx").
  ext text NOT NULL DEFAULT '',
  periodo text NOT NULL DEFAULT 'todos' CHECK (periodo IN ('todos', '7', '30', '365')),
  padrao boolean NOT NULL DEFAULT false,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Um padrão por painel. Índice parcial: só as linhas marcadas como padrão
-- disputam, então cada módulo pode ter quantos filtros quiser e no máximo um
-- pré-selecionado. É o banco garantindo, não a tela.
DROP INDEX IF EXISTS filtros_arquivos_um_padrao_por_modulo;
CREATE UNIQUE INDEX filtros_arquivos_um_padrao_por_modulo
  ON public.filtros_arquivos (modulo) WHERE padrao;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.filtros_arquivos TO authenticated;
GRANT ALL ON public.filtros_arquivos TO service_role;
ALTER TABLE public.filtros_arquivos ENABLE ROW LEVEL SECURITY;

-- Mesmo controle das outras tabelas (migration 20260717171511), com uma
-- diferença: aqui o módulo cobrado é o do PRÓPRIO filtro, e não um fixo. Quem
-- não tem o setor não vê o filtro dele.
DROP POLICY IF EXISTS "Ler filtros do meu painel" ON public.filtros_arquivos;
CREATE POLICY "Ler filtros do meu painel" ON public.filtros_arquivos FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), modulo));

DROP POLICY IF EXISTS "Criar filtros do meu painel" ON public.filtros_arquivos;
CREATE POLICY "Criar filtros do meu painel" ON public.filtros_arquivos FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), modulo));

DROP POLICY IF EXISTS "Editar filtros do meu painel" ON public.filtros_arquivos;
CREATE POLICY "Editar filtros do meu painel" ON public.filtros_arquivos FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), modulo))
WITH CHECK (public.pode_editar_modulo(auth.uid(), modulo));

DROP POLICY IF EXISTS "Excluir filtros do meu painel" ON public.filtros_arquivos;
CREATE POLICY "Excluir filtros do meu painel" ON public.filtros_arquivos FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), modulo));

DROP TRIGGER IF EXISTS tg_filtros_arquivos_upd ON public.filtros_arquivos;
CREATE TRIGGER tg_filtros_arquivos_upd BEFORE UPDATE ON public.filtros_arquivos
  FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();
