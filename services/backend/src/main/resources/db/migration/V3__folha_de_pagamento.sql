-- V3: a folha de pagamento (contratos, folhas, contracheques, lançamentos e rescisões),
-- do módulo `folha` trazido da integra/geral. A decisão V1 da spec foi revista em
-- 19/10/2026: a folha entra, isolada atrás da permissão Folha do cargo.
--
-- `categoria` (em lancamentos_folha) e `motivo` (em rescisoes) são texto SEM `CHECK` de
-- propósito: o Hibernate geraria um com os valores do enum, e o primeiro valor novo
-- quebraria o insert em banco já existente (`docs/claude/folha-de-pagamento.md`).


CREATE TABLE clinplay.contracheques (
    id uuid NOT NULL,
    total_descontos numeric(12,2) NOT NULL,
    total_proventos numeric(12,2) NOT NULL,
    valor_liquido numeric(12,2) NOT NULL,
    contrato_trabalho_id uuid NOT NULL,
    folha_pagamento_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.contracheques FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.contratos_trabalho (
    id uuid NOT NULL,
    admissao date NOT NULL,
    cargo character varying(80) NOT NULL,
    demissao date,
    salario_base numeric(12,2) NOT NULL,
    clin_profissional_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.contratos_trabalho FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.folhas_pagamento (
    id uuid NOT NULL,
    competencia character varying(7) NOT NULL,
    fechada boolean DEFAULT false NOT NULL,
    clinica_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.folhas_pagamento FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.lancamentos_folha (
    id uuid NOT NULL,
    categoria character varying(32) NOT NULL,
    descricao character varying(80),
    natureza character varying(16) NOT NULL,
    quantidade numeric(6,2) NOT NULL,
    tipo character varying(16) NOT NULL,
    valor numeric(10,2) NOT NULL,
    contracheque_id uuid NOT NULL,
    CONSTRAINT lancamentos_folha_natureza_check CHECK (((natureza)::text = ANY ((ARRAY['PROVENTO'::character varying, 'DESCONTO'::character varying])::text[]))),
    CONSTRAINT lancamentos_folha_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['FIXO'::character varying, 'PERCENTUAL'::character varying])::text[])))
);

ALTER TABLE ONLY clinplay.lancamentos_folha FORCE ROW LEVEL SECURITY;

CREATE TABLE clinplay.rescisoes (
    id uuid NOT NULL,
    aviso_indenizado boolean DEFAULT false NOT NULL,
    aviso_previo numeric(12,2) NOT NULL,
    avos_de_ferias integer NOT NULL,
    desligamento_em date NOT NULL,
    dias_de_aviso integer NOT NULL,
    dias_trabalhados integer NOT NULL,
    ferias_proporcionais numeric(12,2) NOT NULL,
    motivo character varying(32) NOT NULL,
    multa_rescisoria numeric(12,2) NOT NULL,
    saldo_fgts numeric(12,2),
    saldo_salario numeric(12,2) NOT NULL,
    contrato_trabalho_id uuid NOT NULL
);

ALTER TABLE ONLY clinplay.rescisoes FORCE ROW LEVEL SECURITY;

ALTER TABLE ONLY clinplay.contracheques
    ADD CONSTRAINT contracheques_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.contratos_trabalho
    ADD CONSTRAINT contratos_trabalho_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.folhas_pagamento
    ADD CONSTRAINT folhas_pagamento_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.lancamentos_folha
    ADD CONSTRAINT lancamentos_folha_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.rescisoes
    ADD CONSTRAINT rescisoes_pkey PRIMARY KEY (id);

ALTER TABLE ONLY clinplay.folhas_pagamento
    ADD CONSTRAINT uk1ang95burpu7w2pv4kb0yxxsj UNIQUE (clinica_id, competencia);

ALTER TABLE ONLY clinplay.contratos_trabalho
    ADD CONSTRAINT ukena14dq70oxmlwt7bi2mwywu8 UNIQUE (clin_profissional_id);

ALTER TABLE ONLY clinplay.contracheques
    ADD CONSTRAINT ukf9thipclrom9rd2lpp5ht1kbn UNIQUE (folha_pagamento_id, contrato_trabalho_id);

ALTER TABLE ONLY clinplay.rescisoes
    ADD CONSTRAINT ukfkregw1o34jhmfss0lcly4m7d UNIQUE (contrato_trabalho_id);

ALTER TABLE ONLY clinplay.contracheques
    ADD CONSTRAINT fk8h6emymqvfsmrxgjiul19hjrh FOREIGN KEY (folha_pagamento_id) REFERENCES clinplay.folhas_pagamento(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.rescisoes
    ADD CONSTRAINT fk8ph5mnl5b7m8imq0cf33q3fk3 FOREIGN KEY (contrato_trabalho_id) REFERENCES clinplay.contratos_trabalho(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.folhas_pagamento
    ADD CONSTRAINT fkajy1irnycuxvafbpagsc96c2p FOREIGN KEY (clinica_id) REFERENCES clinplay.clinicas(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.contratos_trabalho
    ADD CONSTRAINT fkdkniadmq5crmplok7glmubq0 FOREIGN KEY (clin_profissional_id) REFERENCES clinplay.clin_profissionais(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.contracheques
    ADD CONSTRAINT fkj4yiix1qcdithmfw10d3pll5f FOREIGN KEY (contrato_trabalho_id) REFERENCES clinplay.contratos_trabalho(id) ON DELETE CASCADE;

ALTER TABLE ONLY clinplay.lancamentos_folha
    ADD CONSTRAINT fkjyncj2kc7r1m3gflv4ixqavkv FOREIGN KEY (contracheque_id) REFERENCES clinplay.contracheques(id) ON DELETE CASCADE;

ALTER TABLE clinplay.contracheques ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.contratos_trabalho ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.folhas_pagamento ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.lancamentos_folha ENABLE ROW LEVEL SECURITY;

ALTER TABLE clinplay.rescisoes ENABLE ROW LEVEL SECURITY;


REVOKE ALL ON clinplay.contratos_trabalho, clinplay.folhas_pagamento, clinplay.contracheques,
    clinplay.lancamentos_folha, clinplay.rescisoes FROM anon, authenticated;
