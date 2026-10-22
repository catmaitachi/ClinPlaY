import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { situacaoDaClinica } from './situacao.ts';

const assinatura = (situacao: 'ATIVA' | 'EM_ATRASO' | 'CANCELADA') => ({ plano: 'Clínica', situacao, precoMensal: 189 });

describe('situação da clínica na administração', () => {
  it('desativada vence a assinatura, que continua existindo (ADM-Q3)', () => {
    assert.deepEqual(situacaoDaClinica({ desativadaEm: '2026-10-21', assinatura: assinatura('ATIVA') }), { rotulo: 'Desativada' });
  });

  it('ativa, fala a assinatura, com o tom de quem pede atenção', () => {
    assert.deepEqual(situacaoDaClinica({ desativadaEm: null, assinatura: assinatura('ATIVA') }), { rotulo: 'Ativa', tom: 'ok' });
    assert.deepEqual(situacaoDaClinica({ desativadaEm: null, assinatura: assinatura('EM_ATRASO') }), { rotulo: 'Em atraso', tom: 'aviso' });
    assert.deepEqual(situacaoDaClinica({ desativadaEm: null, assinatura: assinatura('CANCELADA') }), { rotulo: 'Cancelada', tom: undefined });
  });

  it('sem assinatura, diz isso em vez de inventar um plano', () => {
    assert.deepEqual(situacaoDaClinica({ desativadaEm: null, assinatura: null }), { rotulo: 'Sem assinatura' });
  });
});
