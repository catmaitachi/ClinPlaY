-- V6: o exercício e a prescrição com os campos da spec de exercícios e de minijogos
-- (EXE "Campos do exercício", MIN "Configuração de tempos"): instruções, cuidados, vídeo,
-- minijogo do catálogo fechado (Bolha e Dash, D22), os cinco tempos, os nomes da ida e da
-- volta e o intervalo em dias. Os seis jogos antigos e os tempos fracionários saem.
-- Plano: ~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md, fatia 4a.

-- ---- Exercício
ALTER TABLE clinplay.exercicios RENAME COLUMN descricao TO instrucoes;
UPDATE clinplay.exercicios SET instrucoes = nome WHERE instrucoes IS NULL OR btrim(instrucoes) = '';
ALTER TABLE clinplay.exercicios ALTER COLUMN instrucoes SET NOT NULL;
ALTER TABLE clinplay.exercicios RENAME COLUMN url_video TO video;
ALTER TABLE clinplay.exercicios ADD COLUMN cuidados character varying(2000);

ALTER TABLE clinplay.exercicios DROP CONSTRAINT exercicios_jogo_check;
ALTER TABLE clinplay.exercicios DROP COLUMN jogo;
ALTER TABLE clinplay.exercicios ADD COLUMN minijogo character varying(20) NOT NULL DEFAULT 'BOLHA';

-- Os tempos antigos vinham em segundos fracionários e sem limite: arredonda e prende nos
-- limites da spec (séries 1..20, repetições 1..100, ida e volta 1..60, descanso 0..600).
ALTER TABLE clinplay.exercicios ADD COLUMN series integer;
ALTER TABLE clinplay.exercicios ADD COLUMN repeticoes integer;
ALTER TABLE clinplay.exercicios ADD COLUMN ida integer;
ALTER TABLE clinplay.exercicios ADD COLUMN volta integer;
ALTER TABLE clinplay.exercicios ADD COLUMN descanso integer;
UPDATE clinplay.exercicios SET
    series = least(20, greatest(1, padrao_vezes)),
    repeticoes = least(100, greatest(1, padrao_repeticoes)),
    ida = least(60, greatest(1, round(padrao_tempo_acao)::integer)),
    volta = least(60, greatest(1, round(padrao_tempo_sub)::integer)),
    descanso = least(600, greatest(0, round(padrao_tempo_descanso)::integer));
ALTER TABLE clinplay.exercicios ALTER COLUMN series SET NOT NULL;
ALTER TABLE clinplay.exercicios ALTER COLUMN repeticoes SET NOT NULL;
ALTER TABLE clinplay.exercicios ALTER COLUMN ida SET NOT NULL;
ALTER TABLE clinplay.exercicios ALTER COLUMN volta SET NOT NULL;
ALTER TABLE clinplay.exercicios ALTER COLUMN descanso SET NOT NULL;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_vezes;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_repeticoes;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_tempo_acao;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_tempo_sub;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_tempo_descanso;
ALTER TABLE clinplay.exercicios DROP COLUMN padrao_tempo_intervalo;

ALTER TABLE clinplay.exercicios ADD COLUMN acao_ida character varying(16) NOT NULL DEFAULT 'Ida';
ALTER TABLE clinplay.exercicios ADD COLUMN acao_volta character varying(16) NOT NULL DEFAULT 'Volta';
ALTER TABLE clinplay.exercicios ADD COLUMN intervalo_dias integer NOT NULL DEFAULT 1;

-- ---- Prescrição: copia os tempos do exercício e passa a valer dali em diante (ACO-Q8)
ALTER TABLE clinplay.prescricoes RENAME COLUMN observacao TO objetivo;
ALTER TABLE clinplay.prescricoes ADD COLUMN series integer;
ALTER TABLE clinplay.prescricoes ADD COLUMN repeticoes integer;
ALTER TABLE clinplay.prescricoes ADD COLUMN ida integer;
ALTER TABLE clinplay.prescricoes ADD COLUMN volta integer;
ALTER TABLE clinplay.prescricoes ADD COLUMN descanso integer;
UPDATE clinplay.prescricoes SET
    series = least(20, greatest(1, custom_vezes)),
    repeticoes = least(100, greatest(1, custom_repeticoes)),
    ida = least(60, greatest(1, round(custom_tempo_acao)::integer)),
    volta = least(60, greatest(1, round(custom_tempo_sub)::integer)),
    descanso = least(600, greatest(0, round(custom_tempo_descanso)::integer));
ALTER TABLE clinplay.prescricoes ALTER COLUMN series SET NOT NULL;
ALTER TABLE clinplay.prescricoes ALTER COLUMN repeticoes SET NOT NULL;
ALTER TABLE clinplay.prescricoes ALTER COLUMN ida SET NOT NULL;
ALTER TABLE clinplay.prescricoes ALTER COLUMN volta SET NOT NULL;
ALTER TABLE clinplay.prescricoes ALTER COLUMN descanso SET NOT NULL;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_vezes;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_repeticoes;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_tempo_acao;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_tempo_sub;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_tempo_descanso;
ALTER TABLE clinplay.prescricoes DROP COLUMN custom_tempo_intervalo;

ALTER TABLE clinplay.prescricoes ADD COLUMN acao_ida character varying(16) NOT NULL DEFAULT 'Ida';
ALTER TABLE clinplay.prescricoes ADD COLUMN acao_volta character varying(16) NOT NULL DEFAULT 'Volta';
ALTER TABLE clinplay.prescricoes ADD COLUMN intervalo_dias integer NOT NULL DEFAULT 1;
ALTER TABLE clinplay.prescricoes ADD COLUMN inicio date;
UPDATE clinplay.prescricoes p SET inicio = a.inicio FROM clinplay.acompanhamentos a WHERE a.id = p.acompanhamento_id;
UPDATE clinplay.prescricoes SET inicio = current_date WHERE inicio IS NULL;
ALTER TABLE clinplay.prescricoes ALTER COLUMN inicio SET NOT NULL;
