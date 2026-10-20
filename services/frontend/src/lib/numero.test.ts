import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lerNumero, numeroParaCampo } from './numero.ts';

describe('lerNumero', () => {
  it('aceita o jeito brasileiro e o americano', () => {
    assert.equal(lerNumero('1.234,56'), 1234.56);
    assert.equal(lerNumero('1234,56'), 1234.56);
    assert.equal(lerNumero('1234.56'), 1234.56);
    assert.equal(lerNumero('R$ 3.000,00'), 3000);
    assert.equal(lerNumero('30%'), 30);
  });
  it('recusa o que não é número, sem virar zero', () => {
    assert.equal(lerNumero(''), null);
    assert.equal(lerNumero('abc'), null);
    assert.equal(lerNumero('1,234'), null);
  });
});

describe('numeroParaCampo', () => {
  it('devolve com vírgula, e com centavos quando pedido', () => {
    assert.equal(numeroParaCampo(1.5), '1,5');
    assert.equal(numeroParaCampo(3000, true), '3.000,00');
  });
});
