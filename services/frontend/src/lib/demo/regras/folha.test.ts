import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calcularRescisao, calcularSalario, totalDoLancamento } from './folha.ts';

/* Os valores do roteiro de teste da integra/geral (salário de R$ 3.000,00), que são os
   mesmos do CalculoDaFolhaTest e do CalculoDaRescisaoTest no servidor. */
describe('totalDoLancamento', () => {
  const salario = 3000;
  it('falta injustificada, 100% de um dia: salário ÷ 30', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'FALTA_INJUSTIFICADA', tipo: 'PERCENTUAL', valor: 100, quantidade: 1 }), 100);
  });
  it('atraso, 100% de 120 minutos: salário ÷ 13.200 × 120 (o atraso conta minutos)', () => {
    assert.equal(totalDoLancamento(salario, { categoria: 'ATRASO', tipo: 'PERCENTUAL', valor: 100, quantidade: 120 }), 27.27);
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

describe('calcularRescisao, com o FGTS estimado', () => {
  const estimada = { salarioBase: 3000, admissao: '2024-03-01', desligamentoEm: '2026-10-18', motivo: 'SEM_JUSTA_CAUSA', avisoIndenizado: true, saldoFgts: null } as const;
  it('31 meses de R$ 260,00 e R$ 432,00 do último dão R$ 8.492,00', () => {
    const r = calcularRescisao(estimada);
    assert.equal(r.saldoFgts, 8492);
    assert.equal(r.saldoFgtsEstimado, true);
    assert.equal(r.multaRescisoria, 3396.8);
  });
  it('no mês da admissão, só os dias trabalhados', () => {
    assert.equal(calcularRescisao({ ...estimada, admissao: '2024-03-15' }).saldoFgts, 8370.67);
  });
  it('o mês com contracheque fechado entra com o FGTS dele', () => {
    const r = calcularRescisao({ ...estimada, fgtsDasFolhasFechadas: { '2026-08': 280, '2026-09': 300 } });
    assert.equal(r.saldoFgts, 8552);
  });
  it('o saldo do extrato não é estimado', () => {
    const r = calcularRescisao({ ...estimada, saldoFgts: 6000 });
    assert.equal(r.saldoFgtsEstimado, false);
    assert.equal(r.multaRescisoria, 2400);
  });
});

/* Os casos do CalculoDoSalarioTest do servidor, conferidos à mão na branch financeiroGerente. */
describe('calcularSalario (RF26)', () => {
  const linha = (categoria: Parameters<typeof totalDoLancamento>[1]['categoria'], natureza: 'PROVENTO' | 'DESCONTO', tipo: 'FIXO' | 'PERCENTUAL', valor: number, quantidade: number, salario: number) =>
    ({ categoria, natureza, total: totalDoLancamento(salario, { categoria, tipo, valor, quantidade }) });

  for (const [salario, inss, irrf, liquido] of [
    [1621, 121.58, 0, 1499.42],
    [3000, 248.6, 0, 2751.4],
    [5000, 501.51, 0, 4498.49],
    [6000, 641.51, 385.1, 4973.39],
    [10000, 988.09, 1569.55, 7442.36],
  ]) {
    it(`salário de ${salario} em outubro de 2026: INSS ${inss}, IRRF ${irrf}`, () => {
      const c = calcularSalario(salario, '2026-10', []);
      assert.deepEqual([c.calculo.inss.valor, c.calculo.irrf.valor, c.valorLiquido], [inss, irrf, liquido]);
    });
  }

  it('R$ 4.000: IRRF de R$ 114,76 em outubro de 2025, e zero em outubro de 2026', () => {
    const em2025 = calcularSalario(4000, '2025-10', []);
    assert.equal(em2025.calculo.inss.valor, 373.41);
    assert.equal(em2025.calculo.irrf.valor, 114.76);
    assert.equal(em2025.calculo.irrf.tabela, '2025-05');
    const em2026 = calcularSalario(4000, '2026-10', []);
    assert.deepEqual([em2026.calculo.irrf.imposto, em2026.calculo.irrf.reducao, em2026.calculo.irrf.valor], [114.76, 114.76, 0]);
  });

  it('adicionais entram na remuneração; benefícios não', () => {
    const c = calcularSalario(3000, '2026-10', [
      linha('PERICULOSIDADE', 'PROVENTO', 'PERCENTUAL', 30, 1, 3000),
      linha('VALE_REFEICAO', 'PROVENTO', 'FIXO', 35, 22, 3000),
      linha('PLANO_DE_SAUDE', 'PROVENTO', 'FIXO', 300, 1, 3000),
    ]);
    assert.deepEqual([c.calculo.remuneracao, c.calculo.inss.valor, c.calculo.fgts.valor, c.totalProventos, c.valorLiquido],
      [3900, 356.6, 312, 4970, 4613.4]);
  });

  it('a pensão é dedução do IRRF', () => {
    const c = calcularSalario(6000, '2026-10', [linha('PENSAO_ALIMENTICIA', 'DESCONTO', 'PERCENTUAL', 20, 1, 6000)]);
    assert.equal(c.calculo.irrf.simplificado, false);
    assert.deepEqual([c.calculo.irrf.base, c.calculo.irrf.imposto, c.calculo.irrf.valor, c.valorLiquido], [4158.49, 260.17, 80.42, 4078.07]);
  });

  it('vale-transporte: 6% do salário base, até o valor do vale', () => {
    assert.equal(calcularSalario(3000, '2026-10', [linha('VALE_TRANSPORTE', 'PROVENTO', 'FIXO', 220, 1, 3000)]).calculo.valeTransporte?.valor, 180);
    assert.equal(calcularSalario(3000, '2026-10', [linha('VALE_TRANSPORTE', 'PROVENTO', 'FIXO', 100, 1, 3000)]).calculo.valeTransporte?.valor, 100);
  });

  it('o 13º tem INSS e IRRF à parte', () => {
    const c = calcularSalario(3000, '2026-10', [linha('DECIMO_TERCEIRO', 'PROVENTO', 'PERCENTUAL', 100, 12, 3000)]);
    assert.equal(c.calculo.decimoTerceiro?.irrf.descontoSimplificado, null);
    assert.deepEqual([c.calculo.decimoTerceiro?.irrf.imposto, c.calculo.decimoTerceiro?.irrf.valor, c.calculo.fgts.valor, c.valorLiquido],
      [24.2, 0, 480, 5502.8]);
    const alto = calcularSalario(8000, '2026-10', [linha('DECIMO_TERCEIRO', 'PROVENTO', 'PERCENTUAL', 100, 12, 8000)]);
    assert.deepEqual([alto.calculo.irrf.valor, alto.calculo.decimoTerceiro?.irrf.valor, alto.calculo.descontosLegais, alto.valorLiquido],
      [1037.85, 1037.85, 3918.72, 12081.28]);
  });

  it('faltas tiram da remuneração e baixam o INSS e o FGTS', () => {
    const c = calcularSalario(3000, '2026-10', [linha('FALTA_INJUSTIFICADA', 'DESCONTO', 'PERCENTUAL', 100, 3, 3000)]);
    assert.deepEqual([c.calculo.remuneracao, c.calculo.inss.valor, c.calculo.fgts.valor, c.totalDescontos, c.valorLiquido],
      [2700, 218.68, 216, 518.68, 2481.32]);
  });
});
