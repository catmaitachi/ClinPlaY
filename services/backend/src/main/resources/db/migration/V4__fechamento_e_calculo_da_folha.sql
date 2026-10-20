-- V4: o fechamento da folha (RF28) e o FGTS estimado da rescisão (RF27), da branch
-- `financeiroGerente`. As tabelas continuam com a RLS forçada da V3; só ganham colunas.
--
-- O fechamento grava o salário e o cargo de cada contracheque: fechada, a folha é o
-- registro do que foi pago, e um reajuste depois disso não pode mudar um mês que passou.
-- Com a folha aberta os dois ficam nulos e o contracheque lê o contrato.

ALTER TABLE clinplay.contracheques ADD COLUMN salario_no_fechamento numeric(12,2);
ALTER TABLE clinplay.contracheques ADD COLUMN cargo_no_fechamento character varying(80);

-- Sem o saldo do extrato, a rescisão estima o FGTS pelo contrato. O campo diz qual dos
-- dois é o número guardado: o recálculo refaz a estimativa, e mantém o que foi digitado.
ALTER TABLE clinplay.rescisoes ADD COLUMN saldo_fgts_estimado boolean DEFAULT false NOT NULL;

-- O atraso passou a contar MINUTOS (divisor 13.200, 220 × 60), e não horas. O atraso em
-- percentual já gravado foi lançado em horas, e sem esta conversão uma hora seria lida
-- como um minuto. O atraso em reais não depende da unidade e fica como está.
UPDATE clinplay.lancamentos_folha SET quantidade = quantidade * 60
WHERE categoria = 'ATRASO' AND tipo = 'PERCENTUAL';
