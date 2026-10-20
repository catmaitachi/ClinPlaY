import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { descreverCalculo, mudarCompetencia, nomeDaCompetencia } from './formato.ts';

describe('formato da folha', () => {
  it('nomeia a competência sem escorregar de mês pelo fuso', () => {
    assert.equal(nomeDaCompetencia('2026-10'), 'outubro de 2026');
  });

  it('anda pelos meses atravessando o ano', () => {
    assert.equal(mudarCompetencia('2026-01', -1), '2025-12');
    assert.equal(mudarCompetencia('2026-12', 1), '2027-01');
  });

  it('descreve a conta do lançamento, sem "× 1"', () => {
    assert.equal(descreverCalculo({ categoria: 'HORA_EXTRA', tipo: 'PERCENTUAL', valor: 150, quantidade: 10 }), '150% da hora × 10');
    assert.equal(descreverCalculo({ categoria: 'PERICULOSIDADE', tipo: 'PERCENTUAL', valor: 30, quantidade: 1 }), '30% do salário');
  });
});
