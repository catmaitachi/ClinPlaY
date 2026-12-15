import type { PedidoDeAdministrador } from './types.ts';

/**
 * Se a área de pedidos aparece. Ela só existe quando há pedido, mas consulta que falhou NÃO
 * é ausência de pedido: some em silêncio e um pedido pendente passaria despercebido.
 */
export function estadoDaArea(consulta: { dados: PedidoDeAdministrador[] | null; erro: string }, visiveis: number, temRecado: boolean) {
  if (consulta.erro) return 'erro' as const;
  return visiveis > 0 || temRecado ? ('lista' as const) : ('escondida' as const);
}

/** Os pedidos de administrador em dois blocos: os que aguardam decisão e os recusados, que ainda podem ser aprovados. */
export function agruparPedidos(lista: PedidoDeAdministrador[]) {
  return {
    aguardando: lista.filter((p) => p.aprovacao === 'PENDENTE'),
    recusados: lista.filter((p) => p.aprovacao === 'RECUSADO'),
  };
}
