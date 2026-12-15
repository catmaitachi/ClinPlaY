import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { agruparPedidos, estadoDaArea } from './pedidos.ts';
import type { PedidoDeAdministrador } from './types.ts';

const pedido = (id: string, aprovacao: PedidoDeAdministrador['aprovacao']): PedidoDeAdministrador => ({
  id,
  nome: `Pessoa ${id}`,
  email: `${id}@exemplo.invalid`,
  pedidoEm: '2026-11-01T12:00:00Z',
  aprovacao,
});

describe('pedidos de administrador', () => {
  it('separa os que aguardam dos recusados, na ordem do servidor', () => {
    const { aguardando, recusados } = agruparPedidos([pedido('a', 'PENDENTE'), pedido('b', 'RECUSADO'), pedido('c', 'PENDENTE')]);
    assert.deepEqual(aguardando.map((p) => p.id), ['a', 'c']);
    assert.deepEqual(recusados.map((p) => p.id), ['b']);
  });

  it('a área aparece com erro quando a consulta falha, e some só quando não há pedido nem recado', () => {
    assert.equal(estadoDaArea({ dados: null, erro: 'Falhou' }, 0, false), 'erro');
    assert.equal(estadoDaArea({ dados: null, erro: '' }, 0, false), 'escondida');
    assert.equal(estadoDaArea({ dados: [], erro: '' }, 0, false), 'escondida');
    assert.equal(estadoDaArea({ dados: [], erro: '' }, 0, true), 'lista');
    assert.equal(estadoDaArea({ dados: [pedido('a', 'PENDENTE')], erro: '' }, 1, false), 'lista');
  });

  it('sem pedidos, duas listas vazias', () => {
    assert.deepEqual(agruparPedidos([]), { aguardando: [], recusados: [] });
  });
});
