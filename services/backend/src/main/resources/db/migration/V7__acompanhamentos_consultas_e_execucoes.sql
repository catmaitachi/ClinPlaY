-- V7: o acompanhamento ganha nome e ciclo (spec de acompanhamentos, ACO-P3), a agenda guarda
-- as consultas, e a execução do paciente passa a existir no servidor (plano 08, tarefa 5).
-- Plano: ~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md, fatias 4b e 4c.

-- ---- Acompanhamento
ALTER TABLE clinplay.acompanhamentos ADD COLUMN titulo character varying(80);
UPDATE clinplay.acompanhamentos
    SET titulo = left(coalesce(nullif(btrim(descricao), ''), 'Acompanhamento'), 80);
ALTER TABLE clinplay.acompanhamentos ALTER COLUMN titulo SET NOT NULL;

-- PROPOSTO, AGUARDANDO_PAGAMENTO, ATIVO, FINALIZADO, RECUSADO, CANCELADO, guardado como texto
-- e sem CHECK: o ciclo vai crescer (suspensão, plano 08) e um CHECK recusaria o valor novo
-- num banco que já existe. O que já existia antes do ciclo estava em andamento ou finalizado
-- pela progressão (decisão do grupo de 12/10/2026), e é migrado assim.
ALTER TABLE clinplay.acompanhamentos ADD COLUMN situacao character varying(30);
UPDATE clinplay.acompanhamentos
    SET situacao = CASE WHEN progressao >= 100 THEN 'FINALIZADO' ELSE 'ATIVO' END;
ALTER TABLE clinplay.acompanhamentos ALTER COLUMN situacao SET NOT NULL;

-- ---- Consultas (plano 07): uma linha por consulta marcada. A próxima é a de hoje em
-- diante; a última, a mais recente que já passou. Duas do mesmo profissional não se
-- sobrepõem (AGE-A01), conferido no serviço.
CREATE TABLE clinplay.consultas (
    id uuid NOT NULL PRIMARY KEY,
    acompanhamento_id uuid NOT NULL REFERENCES clinplay.acompanhamentos(id) ON DELETE CASCADE,
    dia date NOT NULL,
    hora time NOT NULL,
    criada_em timestamp(6) with time zone NOT NULL DEFAULT now()
);
CREATE INDEX ix_consultas_acompanhamento_dia ON clinplay.consultas (acompanhamento_id, dia);
ALTER TABLE clinplay.consultas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.consultas FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.consultas FROM anon, authenticated;

-- ---- Execuções: nasce ao iniciar, vale ao concluir (só a concluída conta para intervalo,
-- barra e sequência), e o feedback vem depois (ACO-A08). Dia e hora são os da clínica.
CREATE TABLE clinplay.execucoes (
    id uuid NOT NULL PRIMARY KEY,
    prescricao_id uuid NOT NULL REFERENCES clinplay.prescricoes(id) ON DELETE CASCADE,
    iniciada_em timestamp(6) with time zone NOT NULL,
    concluida_em timestamp(6) with time zone,
    dia date,
    hora time,
    dificuldade integer CHECK (dificuldade BETWEEN 0 AND 5),
    observacao character varying(500),
    visto boolean NOT NULL DEFAULT false
);
CREATE INDEX ix_execucoes_prescricao ON clinplay.execucoes (prescricao_id, dia);
ALTER TABLE clinplay.execucoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.execucoes FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.execucoes FROM anon, authenticated;
