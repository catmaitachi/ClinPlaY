import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { combina, normalizar } from './busca.ts';

describe('busca das listas do painel', () => {
  it('ignora acento e caixa', () => {
    assert.equal(normalizar('  Lúcia ÁVILA '), 'lucia avila');
    assert.ok(combina('lucia', 'Lúcia Prado'));
    assert.ok(combina('EQUILIBRIO', 'Equilíbrio em pé'));
  });

  it('procura cada palavra, em qualquer ordem e em qualquer dos textos', () => {
    assert.ok(combina('sil ana', 'Ana Paula Silva'));
    assert.ok(combina('otavio joelho', 'Otávio Reis', 'Reabilitação do joelho'));
    assert.ok(!combina('ana souza', 'Ana Paula Silva'));
  });

  it('termo vazio combina com tudo e texto ausente não quebra', () => {
    assert.ok(combina('   ', 'qualquer'));
    assert.ok(combina('bolha', null, undefined, 'Bolha'));
    assert.ok(!combina('dash', null));
  });
});
