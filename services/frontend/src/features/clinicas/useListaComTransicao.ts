import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMovimentoReduzido } from '../minijogo/hooks/useMovimentoReduzido';

/**
 * Uma lista que, quando chega com outra ordem ou outro conteúdo, troca deslizando
 * em vez de saltar: a tela segura a versão antiga por um quadro e entrega a nova
 * dentro de uma View Transition, que move cada item (com `view-transition-name`)
 * do lugar velho para o novo. Sem suporte ou com menos movimento, troca na hora.
 *
 * Serve para a lista de pacientes: um feedback lido, uma consulta marcada ou um
 * paciente que acabou de mandar feedback mudam a linha de bloco, e o olho
 * acompanha para onde ela foi.
 */
export function useListaComTransicao<T>(atual: T[] | null, chave: (item: T) => string): T[] | null {
  const [exibida, setExibida] = useState(atual);
  const movimentoReduzido = useMovimentoReduzido();
  const assinatura = (lista: T[] | null) => (lista ? JSON.stringify(lista.map(chave)) + JSON.stringify(lista) : '');
  const mudou = assinatura(atual) !== assinatura(exibida);

  useEffect(() => {
    if (!mudou) return;
    const trocar = () => flushSync(() => setExibida(atual));
    // A primeira carga (nada exibido ainda) não anima: não há de onde deslizar.
    if (exibida && !movimentoReduzido && document.startViewTransition) document.startViewTransition(trocar);
    else queueMicrotask(trocar);
  }, [mudou, atual, exibida, movimentoReduzido]);

  return exibida ?? atual;
}
