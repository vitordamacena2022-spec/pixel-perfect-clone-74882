-- Rubricas de justificativa do escritório.
--
-- Antes moravam no localStorage do navegador, mas o id da rubrica é gravado
-- dentro da ficha, que mora aqui no banco. Os dois não viajavam juntos: uma
-- rubrica criada num computador não existia no outro, e a MESMA ficha apurava
-- diferente em cada máquina — o dia abonado num virava falta de 8h no outro.
--
-- id é text, e não uuid, de propósito: as rubricas da CLT usam o próprio nome
-- como id ("FÉRIAS", "FALTA (injustificada)"), e é esse texto que já está
-- gravado nas fichas existentes. Trocar para uuid quebraria o histórico.

CREATE TABLE IF NOT EXISTS public.rubricas (
  id text PRIMARY KEY,
  nome text NOT NULL,
  efeito text NOT NULL CHECK (efeito IN ('abona', 'desconta')),
  clt boolean NOT NULL DEFAULT false,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rubricas TO authenticated;
GRANT ALL ON public.rubricas TO service_role;
ALTER TABLE public.rubricas ENABLE ROW LEVEL SECURITY;

-- Mesmo controle das outras tabelas do RH (migration 20260717171511).
-- Os DROP IF EXISTS deixam o script re-executável: CREATE POLICY e CREATE
-- TRIGGER não aceitam IF NOT EXISTS, e rodar duas vezes é o caso comum quando
-- se cola no SQL Editor.
DROP POLICY IF EXISTS "RH ler rubricas" ON public.rubricas;
CREATE POLICY "RH ler rubricas" ON public.rubricas FOR SELECT TO authenticated
USING (public.tem_acesso_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH criar rubricas" ON public.rubricas;
CREATE POLICY "RH criar rubricas" ON public.rubricas FOR INSERT TO authenticated
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH editar rubricas" ON public.rubricas;
CREATE POLICY "RH editar rubricas" ON public.rubricas FOR UPDATE TO authenticated
USING (public.pode_editar_modulo(auth.uid(), 'rh'))
WITH CHECK (public.pode_editar_modulo(auth.uid(), 'rh'));

DROP POLICY IF EXISTS "RH excluir rubricas" ON public.rubricas;
CREATE POLICY "RH excluir rubricas" ON public.rubricas FOR DELETE TO authenticated
USING (public.pode_excluir_modulo(auth.uid(), 'rh'));

DROP TRIGGER IF EXISTS tg_rubricas_upd ON public.rubricas;
CREATE TRIGGER tg_rubricas_upd BEFORE UPDATE ON public.rubricas
  FOR EACH ROW EXECUTE FUNCTION public.tg_updated_at();

-- Semeia as oito da CLT com o efeito que calculo.ts já aplica hoje, para o
-- escritório abrir a tela com a lista pronta em vez de vazia.
INSERT INTO public.rubricas (id, nome, efeito, clt, ordem) VALUES
  ('FALTA (injustificada)', 'FALTA (injustificada)', 'desconta', true, 1),
  ('ATESTADO',             'ATESTADO',              'abona',    true, 2),
  ('FÉRIAS',               'FÉRIAS',                'abona',    true, 3),
  ('FOLGA',                'FOLGA',                 'abona',    true, 4),
  ('AFASTADO',             'AFASTADO',              'abona',    true, 5),
  ('NÃO ADMITIDO',         'NÃO ADMITIDO',          'abona',    true, 6),
  ('DESLIGADO',            'DESLIGADO',             'abona',    true, 7)
ON CONFLICT (id) DO NOTHING;
