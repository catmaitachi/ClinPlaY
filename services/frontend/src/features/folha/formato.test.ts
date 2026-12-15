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

  it('descreve a conta do lançamento nas palavras do formulário da categoria, sem "× 1"', () => {
    assert.equal(descreverCalculo({ categoria: 'HORA_EXTRA', tipo: 'PERCENTUAL', valor: 150, quantidade: 10 }), '10 horas com adicional de 50%');
    assert.equal(descreverCalculo({ categoria: 'ATRASO', tipo: 'PERCENTUAL', valor: 100, quantidade: 30 }), '30 minutos');
    assert.equal(descreverCalculo({ categoria: 'VALE_TRANSPORTE', tipo: 'FIXO', valor: 35, quantidade: 22 }), 'R$\u00a035,00 por dia × 22');
    assert.equal(descreverCalculo({ categoria: 'PERICULOSIDADE', tipo: 'PERCENTUAL', valor: 30, quantidade: 1 }), '30% do salário');
  });

  it('um valor em reais no mês não tem frase: seria o próprio total repetido', () => {
    assert.equal(descreverCalculo({ categoria: 'PLANO_DE_SAUDE', tipo: 'FIXO', valor: 300, quantidade: 1 }), '');
  });

  it('o lançamento fora da forma da categoria cai na frase genérica', () => {
    assert.equal(descreverCalculo({ categoria: 'FALTA_INJUSTIFICADA', tipo: 'PERCENTUAL', valor: 50, quantidade: 2 }), '50% do dia × 2');
  });
});
