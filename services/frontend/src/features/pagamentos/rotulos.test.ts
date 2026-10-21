import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ROTULO_METODO, rotuloDoPagamento, situacaoComPagamento, temValorADevolver } from './rotulos.ts';

/* Os casos do Isaias (repositório da disciplina), com "tratamento" virando "acompanhamento". */
describe('situacaoComPagamento', () => {
  it('o pagamento confirmado mostra o acompanhamento ativo antes de ele ser relido', () => {
    assert.equal(situacaoComPagamento('AGUARDANDO_PAGAMENTO', { status: 'PAGO', metodo: 'PIX' }), 'ATIVO');
    assert.equal(situacaoComPagamento('AGUARDANDO_PAGAMENTO', { status: 'EXPIRADO', metodo: null }), 'CANCELADO');
  });
  it('fora da espera pelo pagamento, a situação do servidor vale como veio', () => {
    assert.equal(situacaoComPagamento('AGUARDANDO_PAGAMENTO', { status: 'PENDENTE', metodo: null }), 'AGUARDANDO_PAGAMENTO');
    assert.equal(situacaoComPagamento('PROPOSTO', null), 'PROPOSTO');
    assert.equal(situacaoComPagamento('ATIVO', { status: 'REEMBOLSADO', metodo: 'PIX' }), 'ATIVO');
  });
});

describe('rotuloDoPagamento', () => {
  it('cada status tem texto e tom', () => {
    assert.deepEqual(rotuloDoPagamento({ status: 'PENDENTE', metodo: null }), { texto: 'Aguardando pagamento', tom: 'aviso' });
    assert.deepEqual(rotuloDoPagamento({ status: 'PAGO', metodo: 'PIX' }), { texto: 'Pago', tom: 'sucesso' });
    assert.deepEqual(rotuloDoPagamento({ status: 'EXPIRADO', metodo: null }), { texto: 'Prazo vencido', tom: 'erro' });
    assert.deepEqual(rotuloDoPagamento({ status: 'REEMBOLSADO', metodo: 'CARTAO' }), { texto: 'Reembolsado', tom: 'info' });
  });
  it('recebido por fora se diz como tal', () => {
    assert.equal(rotuloDoPagamento({ status: 'PAGO', metodo: 'FORA_DA_PLATAFORMA' }).texto, 'Recebido fora da plataforma');
  });
  it('reembolso pedido e ainda não confirmado não aparece como "Pago"', () => {
    const p = { status: 'PAGO' as const, metodo: 'CARTAO' as const, reembolsoSolicitadoEm: '2026-10-20T12:00:00Z', reembolsadoEm: null };
    assert.equal(rotuloDoPagamento(p).texto, 'Reembolso em processamento');
  });
  it('nenhum texto usa travessão', () => {
    for (const status of ['PENDENTE', 'PAGO', 'EXPIRADO', 'CANCELADO', 'REEMBOLSADO'] as const) {
      assert.doesNotMatch(rotuloDoPagamento({ status, metodo: null }).texto, /—/);
    }
    for (const texto of Object.values(ROTULO_METODO)) assert.doesNotMatch(texto, /—/);
  });
});

describe('temValorADevolver', () => {
  it('o que chegou fora do fluxo e ainda não voltou, ou o pago a mais', () => {
    assert.equal(temValorADevolver({ recebidoForaDoFluxo: true, reembolsadoEm: null, pagamentosExcedentes: 0 }), true);
    assert.equal(temValorADevolver({ recebidoForaDoFluxo: true, reembolsadoEm: '2026-10-20T12:00:00Z', pagamentosExcedentes: 0 }), false);
    assert.equal(temValorADevolver({ recebidoForaDoFluxo: false, reembolsadoEm: null, pagamentosExcedentes: 1 }), true);
    assert.equal(temValorADevolver({ recebidoForaDoFluxo: false, reembolsadoEm: null, pagamentosExcedentes: 0 }), false);
  });
});
