import { useSyncExternalStore } from 'react';

function consulta(media: string) {
  const lista = window.matchMedia(media);
  return {
    ler: () => lista.matches,
    assinar: (avisar: () => void) => {
      lista.addEventListener('change', avisar);
      return () => lista.removeEventListener('change', avisar);
    },
  };
}

export const movimentoReduzido = consulta('(prefers-reduced-motion: reduce)');

export function useMovimentoReduzido(): boolean {
  return useSyncExternalStore(movimentoReduzido.assinar, movimentoReduzido.ler);
}

interface NavegadorComMarcas extends Navigator {
  userAgentData?: { brands?: { brand: string }[] };
}

/* A distorção do vidro depende de filtro SVG de deslocamento, e só foi
   conferida no Chromium. `userAgentData` só existe nele, então serve de teste.
   Nos outros navegadores o vidro fica fosco, sem distorção (LAN-P3). */
export const DISTORCE_NA_BORDA =
  (navigator as NavegadorComMarcas).userAgentData?.brands?.some(({ brand }) => brand === 'Chromium') ?? false;
