import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONFIGURACAO_DE_EXEMPLO, CONTAGEM_INICIAL, duracaoDaExecucao, momentoEm } from './roteiro.ts';

const exemplo = CONFIGURACAO_DE_EXEMPLO;
/** Segundos desde o começo para um instante `t` da execução, depois da contagem. */
const naExecucao = (t: number) => CONTAGEM_INICIAL + t;

describe('duração da execução', () => {
  it('MIN-A03 com duas séries, três repetições, ida 4, volta 2 e descanso 10 dura 46 segundos depois da contagem', () => {
    assert.equal(duracaoDaExecucao(exemplo), 46);
  });

  it('MIN-A04 não há descanso depois da última série', () => {
    assert.equal(duracaoDaExecucao({ ...exemplo, series: 1 }), 18);
    const fim = momentoEm(exemplo, naExecucao(45.9));
    assert.equal(fim.fase, 'volta');
    assert.equal(momentoEm(exemplo, naExecucao(46)).fase, 'concluida');
  });

  it('série única não tem descanso', () => {
    const unica = { ...exemplo, series: 1 };
    assert.equal(momentoEm(unica, naExecucao(17.9)).fase, 'volta');
    assert.equal(momentoEm(unica, naExecucao(18)).fase, 'concluida');
  });
});

describe('momento da execução', () => {
  it('começa pela contagem regressiva de 3 segundos', () => {
    const inicio = momentoEm(exemplo, 0);
    assert.equal(inicio.fase, 'contagem');
    assert.equal(inicio.restaNaFase, 3);
    assert.equal(inicio.restaTotal, 46);
    assert.equal(momentoEm(exemplo, 2.5).restaNaFase, 0.5);
  });

  it('divide o exemplo em 18 s de série, 10 s de descanso e 18 s de série', () => {
    assert.equal(momentoEm(exemplo, naExecucao(0)).fase, 'ida');
    assert.equal(momentoEm(exemplo, naExecucao(17.9)).fase, 'volta');
    assert.equal(momentoEm(exemplo, naExecucao(18)).fase, 'descanso');
    assert.equal(momentoEm(exemplo, naExecucao(27.9)).fase, 'descanso');
    assert.equal(momentoEm(exemplo, naExecucao(28)).fase, 'ida');
    assert.equal(momentoEm(exemplo, naExecucao(45.9)).fase, 'volta');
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

  it('o tempo total que falta diminui até zero', () => {
    assert.equal(momentoEm(exemplo, naExecucao(18)).restaTotal, 28);
    assert.equal(momentoEm(exemplo, naExecucao(40)).restaTotal, 6);
    let anterior = Infinity;
    for (let t = 0; t <= 46; t += 0.5) {
      const resta = momentoEm(exemplo, naExecucao(t)).restaTotal;
      assert.ok(resta <= anterior);
      anterior = resta;
    }
    assert.equal(anterior, 0);
  });

  it('instante depois do fim é concluída, na última série, sem tempo restante', () => {
    const fim = momentoEm(exemplo, naExecucao(100));
    assert.deepEqual([fim.fase, fim.serie, fim.repeticao, fim.restaTotal], ['concluida', 2, 3, 0]);
  });

  it('descanso zero passa direto para a série seguinte', () => {
    const semDescanso = { ...exemplo, descanso: 0 };
    assert.equal(duracaoDaExecucao(semDescanso), 36);
    const virada = momentoEm(semDescanso, naExecucao(18));
    assert.deepEqual([virada.fase, virada.serie, virada.repeticao], ['ida', 2, 1]);
  });

  it('instante negativo é o começo da contagem', () => {
    assert.equal(momentoEm(exemplo, -1).restaNaFase, 3);
  });
});
