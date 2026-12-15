import type { Location } from 'react-router-dom';

/**
 * A chave com que o `ScrollRestoration` guarda a rolagem. Toda carga de página
 * inteira chega com a chave "default", e com ela uma tela herdava a rolagem de
 * outra; nesse caso vale o endereço. Na navegação dentro do app, a chave da
 * entrada: tela nova começa no topo e voltar devolve onde estava.
 */
export const chaveDaRolagem = (local: Location) => (local.key === 'default' ? local.pathname : local.key);
