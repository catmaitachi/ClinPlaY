-- V14: preferências de notificação do paciente (RF06 da disciplina; NOT-03, NOT-P1, NOT-P2
-- da spec; tarefa 1 do plano de notificações, só a parte das preferências).
--
-- Uma linha geral por conta (clinica_id nulo), com os lembretes ligados ou não, o horário
-- e o fuso do aparelho; e uma por clínica, só com ligados ou não. O padrão é desligado, e
-- a ausência de linha É o padrão: nada nasce aqui sem o paciente escolher.
--
-- As inscrições de push e a data do último envio ficam para as tarefas do envio, que ainda
-- não existem: esta tabela guarda só a escolha.

CREATE TABLE clinplay.preferencias_de_notificacao (
    id uuid NOT NULL PRIMARY KEY,
    conta_id uuid NOT NULL REFERENCES clinplay.usuarios(id) ON DELETE CASCADE,
    clinica_id uuid REFERENCES clinplay.clinicas(id) ON DELETE CASCADE,
    lembretes_ligados boolean NOT NULL DEFAULT false,
    -- Só na geral (clinica_id nulo).
    horario time(0) without time zone,
    fuso character varying(64),
    CONSTRAINT ck_preferencias_horario_so_na_geral
        CHECK (clinica_id IS NULL OR (horario IS NULL AND fuso IS NULL))
);

-- Uma geral e uma por clínica para cada conta.
CREATE UNIQUE INDEX ux_preferencias_de_notificacao_conta_clinica
    ON clinplay.preferencias_de_notificacao (conta_id, coalesce(clinica_id, '00000000-0000-0000-0000-000000000000'::uuid));

ALTER TABLE clinplay.preferencias_de_notificacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.preferencias_de_notificacao FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.preferencias_de_notificacao FROM anon, authenticated;
