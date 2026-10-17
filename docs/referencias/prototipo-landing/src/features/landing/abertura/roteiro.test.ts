import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONFIGURACAO_DE_EXEMPLO,
  CONTAGEM_INICIAL,
  LIMITES,
  ajustar,
  duracaoDaExecucao,
  momentoEm,
} from './roteiro.ts';

const exemplo = CONFIGURACAO_DE_EXEMPLO;
/** Segundos desde o começo da prévia para um instante `t` da execução. */
const naExecucao = (t: number) => CONTAGEM_INICIAL + t;

describe('duração da execução', () => {
  it('com 2 séries, 3 repetições, ida 4s, volta 2s e descanso 10s dura 46 segundos', () => {
    assert.equal(duracaoDaExecucao(exemplo), 46);
  });

  it('não conta descanso depois da última série', () => {
    assert.equal(duracaoDaExecucao({ ...exemplo, series: 1 }), 18);
  });
});

describe('momento da prévia', () => {
  it('começa pela contagem regressiva de 3 segundos', () => {
    const inicio = momentoEm(exemplo, 0);
    assert.equal(inicio.fase, 'contagem');
    assert.equal(inicio.restaNaFase, 3);
    assert.equal(inicio.restaTotal, 46);
    assert.equal(momentoEm(exemplo, 2.5).restaNaFase, 0.5);
  });

  it('divide o exemplo em 18s de série, 10s de descanso e 18s de série', () => {
    assert.equal(momentoEm(exemplo, naExecucao(0)).fase, 'ida');
    assert.equal(momentoEm(exemplo, naExecucao(17.9)).fase, 'volta');
    assert.equal(momentoEm(exemplo, naExecucao(18)).fase, 'descanso');
    assert.equal(momentoEm(exemplo, naExecucao(27.9)).fase, 'descanso');
    assert.equal(momentoEm(exemplo, naExecucao(28)).fase, 'ida');
    assert.equal(momentoEm(exemplo, naExecucao(45.9)).fase, 'volta');
    assert.equal(momentoEm(exemplo, naExecucao(46)).fase, 'concluida');
  });

  it('cada repetição é uma ida seguida de uma volta', () => {
    const ida = momentoEm(exemplo, naExecucao(2));
    assert.deepEqual([ida.fase, ida.serie, ida.repeticao, ida.progresso], ['ida', 1, 1, 0.5]);

    const volta = momentoEm(exemplo, naExecucao(5));
    assert.deepEqual([volta.fase, volta.repeticao, volta.progresso, volta.restaNaFase], ['volta', 1, 0.5, 1]);

    assert.equal(momentoEm(exemplo, naExecucao(6)).repeticao, 2);
    assert.equal(momentoEm(exemplo, naExecucao(12)).repeticao, 3);
  });

  it('conta a série seguinte depois do descanso', () => {
    const descanso = momentoEm(exemplo, naExecucao(20));
    assert.deepEqual([descanso.serie, descanso.restaNaFase, descanso.progresso], [1, 8, 0.2]);

    const segunda = momentoEm(exemplo, naExecucao(28));
    assert.deepEqual([segunda.serie, segunda.repeticao], [2, 1]);
  });

  it('mostra o tempo total que falta', () => {
    assert.equal(momentoEm(exemplo, naExecucao(18)).restaTotal, 28);
    assert.equal(momentoEm(exemplo, naExecucao(40)).restaTotal, 6);
  });

  it('termina na última série, sem descanso e sem tempo restante', () => {
    const fim = momentoEm(exemplo, naExecucao(100));
    assert.deepEqual([fim.fase, fim.serie, fim.repeticao, fim.restaTotal], ['concluida', 2, 3, 0]);
  });

  it('com descanso zero passa direto de uma série para a outra', () => {
    const semDescanso = { ...exemplo, descanso: 0 };
    assert.equal(duracaoDaExecucao(semDescanso), 36);
    const virada = momentoEm(semDescanso, naExecucao(18));
    assert.deepEqual([virada.fase, virada.serie, virada.repeticao], ['ida', 2, 1]);
  });

  it('trata instante negativo como o começo da contagem', () => {
    assert.equal(momentoEm(exemplo, -1).restaNaFase, 3);
  });
});

describe('ajuste dos tempos', () => {
  it('soma o passo do campo', () => {
    assert.equal(ajustar(exemplo, 'ida', 1).ida, 5);
    assert.equal(ajustar(exemplo, 'descanso', -1).descanso, 5);
  });

  it('não passa dos limites da landing', () => {
    const noTeto = { ...exemplo, series: LIMITES.series.max };
    assert.equal(ajustar(noTeto, 'series', 1).series, LIMITES.series.max);
    assert.equal(ajustar({ ...exemplo, descanso: 0 }, 'descanso', -1).descanso, 0);
    assert.equal(ajustar({ ...exemplo, volta: 1 }, 'volta', -1).volta, 1);
  });

  it('não altera a configuração recebida', () => {
    ajustar(exemplo, 'repeticoes', 1);
    assert.equal(exemplo.repeticoes, 3);
  });
});
