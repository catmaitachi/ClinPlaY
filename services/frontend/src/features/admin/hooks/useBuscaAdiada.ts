import { useEffect, useState } from 'react';

/**
 * A busca do console (`BarraDaAba`) responde a cada tecla, e a do administrador vai ao
 * servidor: o campo mostra o que se digita na hora, e a consulta só sai depois de uma
 * pausa curta, para não disparar uma requisição por letra. Devolve o texto do campo e
 * o que já foi pedido; `aoPedir` roda quando o pedido muda.
 */
export function useBuscaAdiada(inicial: string, aoPedir: (termo: string) => void, espera = 300) {
  const [texto, setTexto] = useState(inicial);
  useEffect(() => {
    if (texto === inicial) return;
    const t = setTimeout(() => aoPedir(texto.trim()), espera);
    return () => clearTimeout(t);
    // `aoPedir` muda a cada render da página; quem decide o pedido é o texto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, inicial, espera]);
  return [texto, setTexto] as const;
}
