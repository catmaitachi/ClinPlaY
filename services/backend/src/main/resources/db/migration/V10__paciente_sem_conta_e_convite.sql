-- V10: o paciente sem conta, o convite enviado pelo sistema e o acompanhamento sem aceite
-- (decisões CLI-L1, ACO-L1 e NOT-L1 do Lucas, 22/10/2026).
--
-- 1. O paciente da clínica pode não ter conta: só nome e contato, até aceitar um convite.
-- 2. A consulta deixa de guardar nome e contato soltos: quem foi marcado sem cadastro vira
--    paciente da clínica sem conta.
-- 3. O convite ganha o paciente sem conta, o telefone, o envio e o aceite.
-- 4. O acompanhamento deixa de ser proposto e aceito: os propostos andam, e entra a data de
--    quando ele passou a esperar o pagamento (o prazo de 7 dias conta dela).

-- ---- 1. Paciente da clínica com conta opcional
ALTER TABLE clinplay.clin_pacientes
    ALTER COLUMN paciente_id DROP NOT NULL,
    ADD COLUMN nome character varying(120),
    ADD COLUMN telefone character varying(20),
    ADD COLUMN email character varying(254),
    ADD COLUMN criado_em timestamp(6) with time zone NOT NULL DEFAULT now();

-- Com conta, ou com nome e ao menos um contato.
ALTER TABLE clinplay.clin_pacientes ADD CONSTRAINT ck_clin_pacientes_quem CHECK (
    paciente_id IS NOT NULL
    OR (nome IS NOT NULL AND (telefone IS NOT NULL OR email IS NOT NULL))
);

-- Um mesmo telefone ou e-mail não vira dois pacientes sem conta na mesma clínica (CLI-A16).
-- O serviço reaproveita antes de criar; o índice segura a corrida entre dois cadastros.
CREATE UNIQUE INDEX ux_clin_pacientes_sem_conta_telefone
    ON clinplay.clin_pacientes (clinica_id, telefone) WHERE paciente_id IS NULL AND telefone IS NOT NULL;
CREATE UNIQUE INDEX ux_clin_pacientes_sem_conta_email
    ON clinplay.clin_pacientes (clinica_id, email) WHERE paciente_id IS NULL AND email IS NOT NULL;

-- ---- 2. As consultas marcadas sem cadastro viram pacientes da clínica sem conta.
-- A chave de cada pessoa é o telefone ou, sem ele, o e-mail. O primeiro nome visto fica.
INSERT INTO clinplay.clin_pacientes (id, clinica_id, paciente_id, ativo, desde, nome, telefone, email, criado_em)
SELECT gen_random_uuid(), x.clinica_id, NULL, true, x.desde, x.nome, x.telefone, x.email, now()
FROM (
    SELECT DISTINCT ON (c.clinica_id, coalesce(c.paciente_telefone, lower(c.paciente_email)))
        c.clinica_id,
        c.paciente_nome AS nome,
        c.paciente_telefone AS telefone,
        lower(c.paciente_email) AS email,
        c.dia AS desde
    FROM clinplay.consultas c
    WHERE c.clin_paciente_id IS NULL AND c.paciente_nome IS NOT NULL
    ORDER BY c.clinica_id, coalesce(c.paciente_telefone, lower(c.paciente_email)), c.dia
) x
-- Duas chaves diferentes podem cair no mesmo e-mail (uma com telefone, outra sem): o índice
-- único recusaria a segunda, e a consulta dela se liga à primeira no UPDATE pelo e-mail.
ON CONFLICT DO NOTHING;

UPDATE clinplay.consultas c
    SET clin_paciente_id = cp.id
    FROM clinplay.clin_pacientes cp
    WHERE c.clin_paciente_id IS NULL
      AND cp.paciente_id IS NULL
      AND cp.clinica_id = c.clinica_id
      AND ((c.paciente_telefone IS NOT NULL AND cp.telefone = c.paciente_telefone)
        OR (c.paciente_telefone IS NULL AND cp.email = lower(c.paciente_email)));

-- Quem sobrou (telefone novo cujo e-mail já era de outro): liga pelo e-mail.
UPDATE clinplay.consultas c
    SET clin_paciente_id = cp.id
    FROM clinplay.clin_pacientes cp
    WHERE c.clin_paciente_id IS NULL
      AND cp.paciente_id IS NULL
      AND cp.clinica_id = c.clinica_id
      AND cp.email = lower(c.paciente_email);

ALTER TABLE clinplay.consultas DROP CONSTRAINT ck_consultas_paciente;
ALTER TABLE clinplay.consultas
    DROP COLUMN paciente_nome,
    DROP COLUMN paciente_telefone,
    DROP COLUMN paciente_email;
ALTER TABLE clinplay.consultas ALTER COLUMN clin_paciente_id SET NOT NULL;

-- ---- 3. O convite: para quem, por onde saiu e quem aceitou
ALTER TABLE clinplay.convites
    ADD COLUMN clin_paciente_id uuid REFERENCES clinplay.clin_pacientes(id) ON DELETE CASCADE,
    ADD COLUMN nome character varying(120),
    ADD COLUMN telefone character varying(20),
    ADD COLUMN enviado_em timestamp(6) with time zone,
    -- O resumo do último envio: os canais que saíram, ou a falha (ResultadoDoEnvio.resumo()).
    ADD COLUMN envio character varying(300),
    ADD COLUMN aceito_em timestamp(6) with time zone,
    ADD COLUMN aceito_por_id uuid REFERENCES clinplay.usuarios(id) ON DELETE SET NULL;

CREATE INDEX ix_convites_clin_paciente ON clinplay.convites (clin_paciente_id);

-- ---- 4. O acompanhamento sem aceite (ACO-L1)
ALTER TABLE clinplay.acompanhamentos ADD COLUMN aguardando_desde timestamp(6) with time zone;

-- O que já esperava o pagamento conta da primeira cobrança (ou de agora, sem nenhuma).
UPDATE clinplay.acompanhamentos a
    SET aguardando_desde = coalesce(
        (SELECT min(p.criado_em) FROM clinplay.pagamentos p WHERE p.acompanhamento_id = a.id), now())
    WHERE a.situacao = 'AGUARDANDO_PAGAMENTO';

-- Os propostos andam como se o paciente tivesse aceitado hoje: com preço, esperam o pagamento;
-- sem preço, começam hoje, e as prescrições que começavam antes passam a começar hoje
-- (como Acompanhamento.ativar faz).
UPDATE clinplay.acompanhamentos
    SET situacao = 'AGUARDANDO_PAGAMENTO', aguardando_desde = now()
    WHERE situacao = 'PROPOSTO' AND valor IS NOT NULL AND valor > 0;

UPDATE clinplay.prescricoes p
    SET inicio = current_date
    FROM clinplay.acompanhamentos a
    WHERE a.id = p.acompanhamento_id AND a.situacao = 'PROPOSTO' AND p.inicio < current_date;

UPDATE clinplay.acompanhamentos
    SET situacao = 'ATIVO', inicio = current_date
    WHERE situacao = 'PROPOSTO';
