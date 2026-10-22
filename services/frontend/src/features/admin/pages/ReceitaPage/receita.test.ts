import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contagem, nomeDoMes, pontosDaReceita, reaisCurtos, topoDaRegua } from './receita.ts';

describe('receita das assinaturas', () => {
  it('escreve dinheiro curto para a régua do gráfico', () => {
    assert.equal(reaisCurtos(0), 'R$\u00a00');
    assert.equal(reaisCurtos(890), 'R$\u00a0890');
    assert.equal(reaisCurtos(1234), 'R$\u00a01,2\u00a0mil');
    assert.equal(reaisCurtos(12000), 'R$\u00a012\u00a0mil');
  });

  it('concorda a palavra com o número', () => {
    assert.equal(contagem(1, 'cancelada', 'canceladas'), '1 cancelada');
    assert.equal(contagem(0, 'vencida', 'vencidas'), '0 vencidas');
  });

  it('arredonda o topo da régua para cima, e nunca para zero', () => {
    assert.equal(topoDaRegua([]), 100);
    assert.equal(topoDaRegua([0, 0]), 100);
    assert.equal(topoDaRegua([940, 1130]), 1500);
    assert.equal(topoDaRegua([89]), 90);
    assert.ok(topoDaRegua([1130]) >= 1130);
  });

  it('põe cada mês na linha com o rótulo curto e a descrição por extenso', () => {
    const [ponto] = pontosDaReceita([{ mes: '2026-10', total: 1130 }]);
    assert.equal(ponto.id, '2026-10');
    assert.equal(ponto.rotulo, 'out');
    assert.equal(ponto.valor, 1130);
    assert.match(ponto.descricao ?? '', /^outubro de 2026: R\$\s1\.130,00 recebidos$/);
  });

  it('dá o nome do mês da competência', () => {
    assert.equal(nomeDoMes('2026-01'), 'janeiro');
  });
});
