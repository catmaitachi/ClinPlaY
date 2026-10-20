import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calcularRescisao, totalDoLancamento } from './folha.ts';

/* Os valores do roteiro de teste da integra/geral (salário de R$ 3.000,00), que são os
   mesmos do CalculoDaFolhaTest e do CalculoDaRescisaoTest no servidor. */
describe('totalDoLancamento', () => {
  const salario = 3000;
  it('falta injustificada, 100% de um dia: salário ÷ 30', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'FALTA_INJUSTIFICADA', tipo: 'PERCENTUAL', valor: 100, quantidade: 1 }), 100);
  });
  it('atraso, 100% de duas horas: salário ÷ 220 × 2', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'ATRASO', tipo: 'PERCENTUAL', valor: 100, quantidade: 2 }), 27.27);
  });
  it('hora extra, 150% de dez horas', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'HORA_EXTRA', tipo: 'PERCENTUAL', valor: 150, quantidade: 10 }), 204.55);
  });
  it('periculosidade, 30% do salário', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'PERICULOSIDADE', tipo: 'PERCENTUAL', valor: 30, quantidade: 1 }), 900);
  });
  it('valor fixo multiplica pela quantidade', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'VALE_REFEICAO', tipo: 'FIXO', valor: 35.5, quantidade: 2 }), 71);
  });
});

describe('calcularRescisao', () => {
  const base = { salarioBase: 3000, admissao: '2024-03-01', desligamentoEm: '2026-10-18', saldoFgts: 6000 };
  it('sem justa causa com aviso indenizado: R$ 10.800,00', () => {
    const r = calcularRescisao({ ...base, motivo: 'SEM_JUSTA_CAUSA', avisoIndenizado: true });
    assert.deepEqual(
      [r.diasTrabalhados, r.saldoSalario, r.diasDeAviso, r.avisoPrevio, r.avosDeFerias, r.feriasProporcionais, r.multaRescisoria, r.total],
      [18, 1800, 36, 3600, 9, 3000, 2400, 10800],
    );
  });
  it('justa causa: só o saldo de salário', () => {
    const r = calcularRescisao({ ...base, motivo: 'JUSTA_CAUSA', avisoIndenizado: false, saldoFgts: null });
    assert.equal(r.total, 1800);
    assert.equal(r.feriasProporcionais, 0);
  });
  it('acordo: metade do aviso e multa de 20%', () => {
    const r = calcularRescisao({ ...base, motivo: 'ACORDO', avisoIndenizado: true });
    assert.equal(r.avisoPrevio, 1800);
    assert.equal(r.multaRescisoria, 1200);
  });
});
