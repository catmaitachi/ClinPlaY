-- V2: o vocabulário da spec (decisão V12). "Tratamento" vira "acompanhamento" no banco,
-- como já virou nos pacotes, nas entidades e na tela. Só renomeia: nenhum dado muda, e
-- as FKs, a chave única de prescrição e a RLS seguem a tabela pelo próprio oid.

ALTER TABLE clinplay.tratamentos RENAME TO acompanhamentos;
ALTER TABLE clinplay.acompanhamentos RENAME CONSTRAINT tratamentos_pkey TO acompanhamentos_pkey;

ALTER TABLE clinplay.lembretes RENAME COLUMN tratamento_id TO acompanhamento_id;
ALTER TABLE clinplay.prescricoes RENAME COLUMN tratamento_id TO acompanhamento_id;

-- A permissão do cargo (plano 03, tarefa 1). A de folha fica: a folha voltou ao escopo
-- em 19/10/2026, isolada atrás desta permissão.
ALTER TABLE clinplay.clin_profissionais RENAME COLUMN perm_admin_tratamentos TO perm_admin_acompanhamentos;
