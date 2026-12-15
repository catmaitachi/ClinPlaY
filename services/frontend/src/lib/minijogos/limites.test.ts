import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIMITES_DO_PRODUTO, validar } from './limites.ts';
import { CONFIGURACAO_DE_EXEMPLO } from './roteiro.ts';

describe('limites da configuração de tempos', () => {
  it('validar aceita os limites da spec nas pontas', () => {
    const pontas = [
      { series: 1, repeticoes: 1, ida: 1, volta: 1, descanso: 0 },
      { series: 20, repeticoes: 100, ida: 60, volta: 60, descanso: 600 },
    ];
    for (const c of pontas) assert.deepEqual(validar(c), {});
  });

  it('validar recusa um além de cada ponta, com a mensagem no campo', () => {
    const casos: Array<[keyof typeof LIMITES_DO_PRODUTO, number]> = [
      ['series', 0],
      ['series', 21],
      ['repeticoes', 0],
      ['repeticoes', 101],
      ['ida', 0],
      ['ida', 61],
      ['volta', 0],
      ['volta', 61],
      ['descanso', -1],
      ['descanso', 601],
    ];
    for (const [campo, valor] of casos) {
      const erros = validar({ ...CONFIGURACAO_DE_EXEMPLO, [campo]: valor });
      assert.deepEqual(Object.keys(erros), [campo], `${campo} = ${valor}`);
      assert.match(erros[campo], /entre \d+ e \d+/);
    }
  });

  it('validar recusa valor que não é inteiro', () => {
    const erros = validar({ ...CONFIGURACAO_DE_EXEMPLO, ida: 2.5 });
    assert.deepEqual(Object.keys(erros), ['ida']);
  });

  it('aceita limites próprios, como os mais curtos da prévia', () => {
    const curtos = { ...LIMITES_DO_PRODUTO, series: { min: 1, max: 5 } };
    assert.deepEqual(Object.keys(validar({ ...CONFIGURACAO_DE_EXEMPLO, series: 6 }, curtos)), ['series']);
  });

  it('o intervalo em dias vai de 1 a 30', () => {
    assert.deepEqual(LIMITES_DO_PRODUTO.intervaloDias, { min: 1, max: 30 });
  });
});
