-- Situação do funcionário: ativo, temporário ou inativo.
--
-- Hoje `funcionarios` só tem nome, jornada e salário. Quem sai da empresa
-- precisa ser EXCLUÍDO para parar de aparecer nos seletores — e excluir arranca
-- a pessoa das fichas antigas, que são documento. Marcar como inativo resolve:
-- some das listas de trabalho e continua no histórico.
--
-- `admissao` e `demissao` entram junto porque são a mesma conversa. Elas também
-- são a resposta barata para o caso do "NÃO ADMITIDO parcial": um dia fora do
-- contrato não é dia devido, e isso se sabe pela data, sem inventar rateio de
-- jornada por período.
--
-- ADD COLUMN com default constante não reescreve a tabela no Postgres 11+ (o
-- default fica como metadado), então não trava nada mesmo com a tabela cheia.

ALTER TABLE public.funcionarios
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ativo';

ALTER TABLE public.funcionarios
  ADD COLUMN IF NOT EXISTS admissao date;

ALTER TABLE public.funcionarios
  ADD COLUMN IF NOT EXISTS demissao date;

-- ADD CONSTRAINT não aceita IF NOT EXISTS: sem o DROP nomeado antes, rodar o
-- script duas vezes falharia. E rodar duas vezes é o caso comum ao colar no
-- SQL Editor.
ALTER TABLE public.funcionarios
  DROP CONSTRAINT IF EXISTS funcionarios_status_valido;
ALTER TABLE public.funcionarios
  ADD CONSTRAINT funcionarios_status_valido
  CHECK (status IN ('ativo', 'temporario', 'inativo'));

-- Os seletores filtram por status; sem índice isso é varredura em toda leitura.
CREATE INDEX IF NOT EXISTS funcionarios_status_idx ON public.funcionarios (status);

COMMENT ON COLUMN public.funcionarios.status IS
  'ativo | temporario | inativo. Inativo some dos seletores e permanece nas fichas já lançadas.';
