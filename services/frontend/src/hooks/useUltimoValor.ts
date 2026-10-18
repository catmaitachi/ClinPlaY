import { useState } from 'react';

/**
 * O último valor não nulo. Serve para uma tela que relê os dados (depois de uma
 * ação, de um interruptor) continuar mostrando o que tinha enquanto a resposta
 * nova não chega, em vez de desmontar tudo e piscar o esqueleto.
 *
 * Atualiza o estado durante a renderização, que é o padrão do React para estado
 * derivado de prop: a próxima renderização já sai com o valor guardado.
 */
export function useUltimoValor<T>(valor: T | null): T | null {
  const [ultimo, setUltimo] = useState(valor);
  if (valor !== null && valor !== ultimo) setUltimo(valor);
  return valor ?? ultimo;
}
