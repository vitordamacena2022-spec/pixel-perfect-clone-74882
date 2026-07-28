-- Ocorrências cadastradas pelo escritório para uma empresa específica.
--
-- As oito da CLT (FALTA, ATESTADO, FÉRIAS, FOLGA, AFASTADO, NÃO ADMITIDO,
-- DESLIGADO) continuam fixas no código e valem para todas as empresas. Esta
-- coluna guarda só o que é particular de cada uma — o descanso obrigatório de um
-- caminhoneiro, por exemplo, que não é categoria da CLT e também não é falta.
--
-- Formato, igual ao de feriados_extras:
--   [{"nome": "Descanso obrigatório", "efeito": "abona"}]
--
-- O campo `efeito` é obrigatório na aplicação porque entra na apuração:
--   "abona"    zera as horas previstas do dia
--   "desconta" mantém o dia devido, e ele vira falta
--
-- Aditiva e com default: empresas existentes passam a ter [] e nada muda na
-- apuração de nenhuma ficha já fechada.
--
-- Não cria policy nova: a coluna herda o RLS de public.empresas, que já é
-- controlado pelo módulo 'rh' (migration 20260717171511).

ALTER TABLE public.empresas
  ADD COLUMN IF NOT EXISTS ocorrencias jsonb NOT NULL DEFAULT '[]'::jsonb;
