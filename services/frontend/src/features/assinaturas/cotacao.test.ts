import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cotacaoPorExtenso, usoDoLimite } from './cotacao.ts';

const moeda = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const cotacao = (p: Partial<Parameters<typeof cotacaoPorExtenso>[0]>) => ({
  precoCheio: 90, mesGratis: false, mesesComDesconto: 0, valorComDesconto: 90, cupomId: null, ...p,
});

describe('a cotação por extenso', () => {
  it('só o preço cheio', () => {
    assert.equal(cotacaoPorExtenso(cotacao({}), moeda), 'R$ 90,00 por mês');
  });
  it('com o mês grátis', () => {
    assert.equal(cotacaoPorExtenso(cotacao({ mesGratis: true }), moeda), '1º mês grátis, depois R$ 90,00 por mês');
  });
  it('com cupom de um mês', () => {
    assert.equal(cotacaoPorExtenso(cotacao({ mesesComDesconto: 1, valorComDesconto: 45, cupomId: 'c' }), moeda), '1 mês de R$ 45,00, depois R$ 90,00 por mês');
  });
  it('mês grátis e cupom de três meses', () => {
    assert.equal(
      cotacaoPorExtenso(cotacao({ mesGratis: true, mesesComDesconto: 3, valorComDesconto: 45, cupomId: 'c' }), moeda),
      '1º mês grátis, depois 3 meses de R$ 45,00, depois R$ 90,00 por mês',
    );
  });
  it('cupom de 100% vira meses sem custo', () => {
    assert.equal(cotacaoPorExtenso(cotacao({ mesesComDesconto: 2, valorComDesconto: 0, cupomId: 'c' }), moeda), '2 meses sem custo, depois R$ 90,00 por mês');
  });
  it('plano grátis', () => {
    assert.equal(cotacaoPorExtenso(cotacao({ precoCheio: 0, valorComDesconto: 0 }), moeda), 'Grátis');
  });
  it('nenhuma saída tem travessão', () => {
    const saida = cotacaoPorExtenso(cotacao({ mesGratis: true, mesesComDesconto: 3, valorComDesconto: 45, cupomId: 'c' }), moeda);
    assert.ok(!saida.includes('—'));
  });
});

describe('o uso de um limite', () => {
  it('a fração e se chegou ao limite', () => {
    assert.deepEqual(usoDoLimite(3, 10), { fracao: 0.3, atingido: false });
    assert.deepEqual(usoDoLimite(10, 10), { fracao: 1, atingido: true });
  });
  it('acima do limite (a volta ao Gratuito aceita) para em 1 e conta como atingido', () => {
    assert.deepEqual(usoDoLimite(12, 10), { fracao: 1, atingido: true });
  });
  it('limite zero não divide por zero', () => {
    assert.deepEqual(usoDoLimite(0, 0), { fracao: 1, atingido: true });
  });
});
