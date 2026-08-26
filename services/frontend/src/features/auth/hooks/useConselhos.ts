import { useEffect, useState } from 'react';
import { listarConselhos } from '../api';
import type { Conselho } from '../types';

/** Carrega os conselhos profissionais mantidos pelo admin (`GET /api/conselhos`). */
export function useConselhos(ativo = true) {
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!ativo) return;

    let cancelado = false;
    setCarregando(true);

    listarConselhos()
      .then((lista) => {
        if (!cancelado) setConselhos(lista);
      })
      .catch(() => {
        if (!cancelado) setConselhos([]);
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [ativo]);

  return { conselhos, carregando };
}
