-- V12: a posição do exercício (deitado, sentado, em pé ou uma que a clínica escreve), 22/10/2026.
--
-- O nome é livre e o ícone sai de uma lista fechada (a do `BibliotecaService`): o ícone é
-- glifo da fonte do Material Symbols, e nome fora da lista apareceria escrito na tela.
-- Opcional: os exercícios que já existem ficam sem posição até alguém editar.

ALTER TABLE clinplay.exercicios
    ADD COLUMN posicao varchar(24),
    ADD COLUMN posicao_icone varchar(40);

-- A prescrição copia a posição do exercício ao prescrever, como os tempos, e o
-- profissional pode trocá-la para um paciente.
ALTER TABLE clinplay.prescricoes
    ADD COLUMN posicao varchar(24),
    ADD COLUMN posicao_icone varchar(40);
