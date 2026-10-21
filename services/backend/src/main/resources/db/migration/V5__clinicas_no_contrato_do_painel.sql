-- V5: a clínica, os vínculos e o histórico no formato que o painel lê
-- (services/frontend/src/features/clinicas/types.ts, servido pela demo em lib/demo/servidor.ts).
-- Plano: ~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md, fatia 3.

-- Clínica: CNPJ opcional (CLI-04), pública ou privada (nasce privada) e fuso próprio, porque
-- o dia de um exercício vira à meia-noite da clínica.
ALTER TABLE clinplay.clinicas ALTER COLUMN cnpj DROP NOT NULL;
ALTER TABLE clinplay.clinicas ADD COLUMN publica boolean NOT NULL DEFAULT false;
ALTER TABLE clinplay.clinicas ADD COLUMN fuso character varying(60) NOT NULL DEFAULT 'America/Sao_Paulo';

-- Vínculo desativável (D20, CLI-Q6) em vez de apagado: o histórico e a folha ficam.
ALTER TABLE clinplay.clin_profissionais ADD COLUMN ativo boolean NOT NULL DEFAULT true;
ALTER TABLE clinplay.clin_profissionais ADD COLUMN desde date NOT NULL DEFAULT current_date;
ALTER TABLE clinplay.clin_pacientes ADD COLUMN ativo boolean NOT NULL DEFAULT true;
ALTER TABLE clinplay.clin_pacientes ADD COLUMN desde date NOT NULL DEFAULT current_date;

-- Modo seguro do profissional (IDE-18, plano 02 tarefa 6).
ALTER TABLE clinplay.fisioterapeutas ADD COLUMN modo_seguro boolean NOT NULL DEFAULT false;

-- Convite dirigido a um e-mail (D19). O código continua: é por ele que o convite se aceita.
ALTER TABLE clinplay.convites ADD COLUMN email character varying(255);

-- Histórico: "[autor] [ação] [alvo]", com o tipo que decide o ícone. O nome do autor e o do
-- alvo ficam gravados porque o vínculo pode ser desativado ou sumir depois.
ALTER TABLE clinplay.eventos_historico DROP CONSTRAINT eventos_historico_tipo_check;
ALTER TABLE clinplay.eventos_historico ALTER COLUMN tipo TYPE character varying(40);
ALTER TABLE clinplay.eventos_historico ADD COLUMN autor_nome character varying(120);
ALTER TABLE clinplay.eventos_historico ADD COLUMN acao character varying(300);
ALTER TABLE clinplay.eventos_historico ADD COLUMN alvo_tipo character varying(20);
ALTER TABLE clinplay.eventos_historico ADD COLUMN alvo_id uuid;
ALTER TABLE clinplay.eventos_historico ADD COLUMN alvo_nome character varying(160);

-- O pedido de vínculo e o convite criado não são eventos do histórico do painel (os pedidos
-- aparecem no trilho ao vivo enquanto pendentes). As linhas antigas deles são de teste.
DELETE FROM clinplay.eventos_historico WHERE tipo = 'SOLICITOU' OR entidade = 'CONVITE';

UPDATE clinplay.eventos_historico SET tipo = CASE
        WHEN tipo = 'CRIOU' AND entidade = 'CLINICA' THEN 'CLINICA_CRIADA'
        WHEN tipo = 'EDITOU' AND entidade = 'CLINICA' THEN 'CLINICA_EDITADA'
        WHEN tipo = 'CRIOU' AND entidade = 'EXERCICIO' THEN 'EXERCICIO_CRIADO'
        WHEN tipo = 'EDITOU' AND entidade = 'EXERCICIO' THEN 'EXERCICIO_EDITADO'
        WHEN tipo = 'EXCLUIU' AND entidade = 'EXERCICIO' THEN 'EXERCICIO_EXCLUIDO'
        WHEN tipo = 'EDITOU' AND entidade = 'PROFISSIONAL' THEN 'PERMISSAO_ALTERADA'
        WHEN tipo = 'CRIOU' AND entidade = 'ACOMPANHAMENTO' THEN 'TRATAMENTO_PROPOSTO'
        WHEN tipo IN ('EDITOU', 'EXCLUIU') AND entidade = 'ACOMPANHAMENTO' THEN 'TRATAMENTO_EDITADO'
        WHEN tipo = 'FINALIZOU' THEN 'TRATAMENTO_FINALIZADO'
        WHEN tipo IN ('APROVOU', 'VINCULOU') THEN 'VINCULO_APROVADO'
        WHEN tipo = 'RECUSOU' THEN 'VINCULO_RECUSADO'
        WHEN tipo = 'DESVINCULOU' THEN 'VINCULO_DESATIVADO'
        ELSE 'CLINICA_EDITADA'
    END,
    acao = descricao;

UPDATE clinplay.eventos_historico e SET autor_nome = u.nome
    FROM clinplay.clin_profissionais cp JOIN clinplay.usuarios u ON u.id = cp.profissional_id
    WHERE cp.id = e.clin_profissional_id;

ALTER TABLE clinplay.eventos_historico ALTER COLUMN acao SET NOT NULL;
ALTER TABLE clinplay.eventos_historico DROP COLUMN descricao;
ALTER TABLE clinplay.eventos_historico DROP COLUMN entidade;

-- O recorde da sequência de dias (plano 09, tarefa 2): o maior valor já alcançado, que a
-- conta a partir das execuções não reconstrói depois que a prescrição sai.
CREATE TABLE clinplay.recordes_de_streak (
    paciente_id uuid NOT NULL PRIMARY KEY REFERENCES clinplay.usuarios(id) ON DELETE CASCADE,
    recorde integer NOT NULL DEFAULT 0,
    atualizado_em timestamp(6) with time zone NOT NULL DEFAULT now()
);
ALTER TABLE clinplay.recordes_de_streak ENABLE ROW LEVEL SECURITY;
ALTER TABLE ONLY clinplay.recordes_de_streak FORCE ROW LEVEL SECURITY;
REVOKE ALL ON clinplay.recordes_de_streak FROM anon, authenticated;
