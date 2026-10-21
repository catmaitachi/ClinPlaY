-- V8: a cobrança do acompanhamento pelo Mercado Pago (spec de pagamentos, revisada em
-- 20/10/2026: Mercado Pago real em sandbox, conta da clínica por OAuth). Portado do Isaias
-- (commit b1061f8 do repositório da disciplina), que ainda não tinha migration.
-- Plano: ~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md, fatia 7.

-- Uma linha por CONEXÃO, e não por clínica: trocar de conta desconecta a anterior, que fica,
-- porque cada pagamento aponta para a conta que valia quando a cobrança nasceu (PAG-A06).
-- Os tokens só entram cifrados (AES-256-GCM, CifraDeTokens).
CREATE TABLE clinplay.contas_de_recebimento (
    id uuid NOT NULL PRIMARY KEY,
    clinica_id uuid NOT NULL REFERENCES clinplay.clinicas(id) ON DELETE CASCADE,
    situacao character varying(16) NOT NULL,
    id_no_gateway bigint NOT NULL,
    modo_teste boolean NOT NULL,
    access_token_cifrado character varying(1024),
    refresh_token_cifrado character varying(1024),
    token_expira_em timestamp(6) with time zone,
    conectada_por uuid NOT NULL,
    conectada_em timestamp(6) with time zone NOT NULL,
    desconectada_em timestamp(6) with time zone
);
CREATE INDEX ix_contas_receb_clinica_situacao ON clinplay.contas_de_recebimento (clinica_id, situacao);

-- Status e método como texto, sem CHECK (a mesma razão da situação do acompanhamento). O
-- servidor nunca guarda dado de cartão (PAG-P1): só o id do pagamento no Mercado Pago.
CREATE TABLE clinplay.pagamentos (
    id uuid NOT NULL PRIMARY KEY,
    acompanhamento_id uuid NOT NULL REFERENCES clinplay.acompanhamentos(id) ON DELETE CASCADE,
    clinica_id uuid NOT NULL REFERENCES clinplay.clinicas(id) ON DELETE CASCADE,
    conta_de_recebimento_id uuid NOT NULL REFERENCES clinplay.contas_de_recebimento(id) ON DELETE CASCADE,
    valor numeric(12,2) NOT NULL,
    metodo character varying(24),
    status character varying(16) NOT NULL,
    pago_em timestamp(6) with time zone,
    expira_em timestamp(6) with time zone NOT NULL,
    criado_em timestamp(6) with time zone NOT NULL,
    id_externo character varying(40) UNIQUE,
    preferencia_id character varying(80),
    link_de_pagamento character varying(500),
    recebido_fora_do_fluxo boolean NOT NULL DEFAULT false,
    pagamentos_excedentes character varying(400),
    reembolso_solicitado_em timestamp(6) with time zone,
    reembolsado_em timestamp(6) with time zone
);
CREATE INDEX ix_pagamentos_acompanhamento ON clinplay.pagamentos (acompanhamento_id);
CREATE INDEX ix_pagamentos_clinica_criado ON clinplay.pagamentos (clinica_id, criado_em);
CREATE INDEX ix_pagamentos_status_expira ON clinplay.pagamentos (status, expira_em);

ALTER TABLE clinplay.contas_de_recebimento ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.contas_de_recebimento FORCE ROW LEVEL SECURITY;
ALTER TABLE clinplay.pagamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.pagamentos FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.contas_de_recebimento, clinplay.pagamentos FROM anon, authenticated;
