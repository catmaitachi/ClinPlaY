import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

function preferenciaDaConta(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.reduzirMovimento === 'true';
}

/**
 * Menos movimento pedido por qualquer das duas vias: o sistema operacional
 * (`prefers-reduced-motion`) ou a preferência da conta, que o
 * `AplicarPreferencias` escreve em `data-reduzir-movimento` na raiz. A conta só
 * soma ao sistema, nunca o desliga.
 */
export function useMovimentoReduzido(): boolean {
  const doSistema = usePrefersReducedMotion();
  const [daConta, setDaConta] = useState(preferenciaDaConta);

  useEffect(() => {
    const observador = new MutationObserver(() => setDaConta(preferenciaDaConta()));
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduzir-movimento'] });
    return () => observador.disconnect();
  }, []);

  return doSistema || daConta;
}
