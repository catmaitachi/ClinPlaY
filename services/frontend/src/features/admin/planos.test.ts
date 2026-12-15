import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { limiteDiminuido, planosDoCupom } from './planos.ts';

const limites = (p: number, pa: number, a: number, e: number) => ({ PROFISSIONAIS: p, PACIENTES: pa, ACOMPANHAMENTOS: a, EXERCICIOS: e });

describe('limites de plano em uso', () => {
  it('devolve só os tipos que caíram', () => {
    assert.deepEqual(limiteDiminuido(limites(5, 50, 50, 100), limites(4, 60, 50, 99)), ['PROFISSIONAIS', 'EXERCICIOS']);
  });

  it('vazio quando todos sobem ou ficam', () => {
    assert.deepEqual(limiteDiminuido(limites(5, 50, 50, 100), limites(5, 51, 50, 200)), []);
  });
});

describe('os planos que o formulário de cupom oferece', () => {
  const plano = (id: string, precoMensal: number) => ({ id, nome: id, descricao: null, precoMensal, limites: limites(1, 1, 1, 1), noCatalogo: true, padrao: false, estatisticasConsolidadas: false, emUso: false });
  it('os pagos, e o grátis que o cupom já tinha (senão o vínculo some em silêncio ao salvar)', () => {
    const planos = [plano('gratis', 0), plano('equipe', 90), plano('antigo', 0)];
    assert.deepEqual(planosDoCupom(planos, ['antigo']).map((p) => p.id), ['equipe', 'antigo']);
  });
});
