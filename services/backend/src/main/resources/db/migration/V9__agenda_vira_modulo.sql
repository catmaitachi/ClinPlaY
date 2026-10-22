-- V9: a agenda vira módulo à parte (spec/modulos/agenda.md, decisões AGE-L1 a AGE-L6 de
-- 21/10/2026). A consulta deixa de pertencer ao acompanhamento: ela tem clínica, profissional
-- e paciente próprios, o paciente pode ser só nome e contato, e o acompanhamento passa a ser
-- opcional. Entram também as faixas de horário de atendimento.

-- ---- Consultas: as colunas novas nascem nulas, são preenchidas a partir do acompanhamento
-- de cada linha que já existe e só então ficam obrigatórias.
ALTER TABLE clinplay.consultas
    ADD COLUMN clinica_id uuid REFERENCES clinplay.clinicas(id) ON DELETE CASCADE,
    ADD COLUMN clin_profissional_id uuid REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE,
    ADD COLUMN clin_paciente_id uuid REFERENCES clinplay.clin_pacientes(id) ON DELETE CASCADE,
    ADD COLUMN paciente_nome character varying(120),
    ADD COLUMN paciente_telefone character varying(20),
    ADD COLUMN paciente_email character varying(254),
    ADD COLUMN duracao_min integer NOT NULL DEFAULT 60 CHECK (duracao_min BETWEEN 5 AND 480),
    -- MARCADA, CONFIRMADA, CANCELADA, como texto e sem CHECK: realizada e falta vêm depois
    -- (AGE-L6), e um CHECK recusaria o valor novo num banco que já existe (mesma razão da V7).
    ADD COLUMN situacao character varying(20) NOT NULL DEFAULT 'MARCADA',
    ADD COLUMN confirmada_em timestamp(6) with time zone,
    ADD COLUMN cancelada_em timestamp(6) with time zone,
    ADD COLUMN cancelada_por character varying(20),
    ADD COLUMN criada_por uuid;

UPDATE clinplay.consultas c
    SET clinica_id = cp.clinica_id,
        clin_profissional_id = a.clin_profissional_id,
        clin_paciente_id = a.clin_paciente_id,
        -- Antes da V9 toda consulta durava 50 minutos (Consulta.DURACAO_MINUTOS).
        duracao_min = 50
    FROM clinplay.acompanhamentos a
    JOIN clinplay.clin_profissionais cp ON cp.id = a.clin_profissional_id
    WHERE a.id = c.acompanhamento_id;

ALTER TABLE clinplay.consultas
    ALTER COLUMN clinica_id SET NOT NULL,
    ALTER COLUMN clin_profissional_id SET NOT NULL;

-- O acompanhamento vira opcional, e apagar o acompanhamento não apaga a consulta.
ALTER TABLE clinplay.consultas ALTER COLUMN acompanhamento_id DROP NOT NULL;
ALTER TABLE clinplay.consultas DROP CONSTRAINT consultas_acompanhamento_id_fkey;
ALTER TABLE clinplay.consultas ADD CONSTRAINT consultas_acompanhamento_id_fkey
    FOREIGN KEY (acompanhamento_id) REFERENCES clinplay.acompanhamentos(id) ON DELETE SET NULL;

-- O paciente é obrigatório: o vínculo, ou um nome com ao menos um contato (AGE-A02).
ALTER TABLE clinplay.consultas ADD CONSTRAINT ck_consultas_paciente CHECK (
    clin_paciente_id IS NOT NULL
    OR (paciente_nome IS NOT NULL AND (paciente_telefone IS NOT NULL OR paciente_email IS NOT NULL))
);

-- A agenda de um profissional (a sobreposição vale entre clínicas, por isso não leva a clínica)
-- e a de uma clínica num intervalo de dias.
CREATE INDEX ix_consultas_profissional_dia ON clinplay.consultas (clin_profissional_id, dia);
CREATE INDEX ix_consultas_clinica_dia ON clinplay.consultas (clinica_id, dia);
CREATE INDEX ix_consultas_paciente ON clinplay.consultas (clin_paciente_id);

-- ---- Horários de atendimento (AGE-01): um guia, não uma trava (AGE-Q5).
CREATE TABLE clinplay.horarios_de_atendimento (
    id uuid NOT NULL PRIMARY KEY,
    clin_profissional_id uuid NOT NULL REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE,
    -- 1 = segunda ... 7 = domingo (ISO-8601, o DayOfWeek do Java).
    dia_semana integer NOT NULL CHECK (dia_semana BETWEEN 1 AND 7),
    inicio time NOT NULL,
    fim time NOT NULL,
    duracao_min integer NOT NULL DEFAULT 60 CHECK (duracao_min BETWEEN 5 AND 480),
    CHECK (fim > inicio)
);
CREATE INDEX ix_horarios_profissional ON clinplay.horarios_de_atendimento (clin_profissional_id, dia_semana);
ALTER TABLE clinplay.horarios_de_atendimento ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.horarios_de_atendimento FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.horarios_de_atendimento FROM anon, authenticated;
