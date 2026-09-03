import { useEffect, useState } from 'react';
import { listarConselhos } from '../api';
import type { Conselho } from '../types';

/**
 * Carrega os conselhos profissionais mantidos pelo admin (`GET /api/conselhos`).
 *
 * `carregando` NÃO é estado: ele é a leitura de "está ativo e a resposta ainda
 * não chegou". Como estado, ele precisava de um `setCarregando(true)` no corpo
 * do efeito, e todo estado que um efeito acerta logo depois de montar custa um
 * render a mais antes da primeira pintura. `null` na lista é o "ainda não
 * respondeu", e a lista vazia é uma resposta legítima (nenhum conselho
 * cadastrado): são coisas diferentes e agora se distinguem.
 */
export function useConselhos(ativo = true) {
  const [lista, setLista] = useState<Conselho[] | null>(null);

  useEffect(() => {
    if (!ativo) return;

    let cancelado = false;

    listarConselhos()
      .then((recebida) => {
        if (!cancelado) setLista(recebida);
      })
      .catch(() => {
        if (!cancelado) setLista([]);
      });

    return () => {
      cancelado = true;
    };
  }, [ativo]);

  return { conselhos: lista ?? [], carregando: ativo && lista === null };
}
