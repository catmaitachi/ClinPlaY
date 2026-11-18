-- V13: passagem de posse da clínica (RF35 da disciplina; CLI-Q2, CLI-A12 da spec).
--
-- Cada clínica tem exatamente um responsável, e a posse só muda depois do aceite de quem a
-- recebe. A passagem guarda de qual vínculo para qual vínculo ela foi proposta e em que pé
-- está. Enquanto ela espera, nada muda nas permissões; no aceite, o vínculo de destino vira
-- dono e o de origem fica sem nenhuma permissão, na mesma transação.

CREATE TABLE clinplay.passagens_de_posse (
    id uuid NOT NULL PRIMARY KEY,
    clinica_id uuid NOT NULL REFERENCES clinplay.clinicas(id) ON DELETE CASCADE,
    de_vinculo_id uuid NOT NULL REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE,
    para_vinculo_id uuid NOT NULL REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE,
    situacao character varying(12) NOT NULL
        CHECK (situacao IN ('PENDENTE', 'ACEITA', 'RECUSADA', 'CANCELADA')),
    proposta_em timestamp(6) with time zone NOT NULL,
    respondida_em timestamp(6) with time zone
);

-- Uma pendente por clínica: é o banco que segura duas propostas ao mesmo tempo.
CREATE UNIQUE INDEX ux_passagens_de_posse_pendente
    ON clinplay.passagens_de_posse (clinica_id) WHERE situacao = 'PENDENTE';
CREATE INDEX ix_passagens_de_posse_para
    ON clinplay.passagens_de_posse (para_vinculo_id) WHERE situacao = 'PENDENTE';

ALTER TABLE clinplay.passagens_de_posse ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.passagens_de_posse FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.passagens_de_posse FROM anon, authenticated;
