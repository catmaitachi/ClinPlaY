import { useEffect, useRef, useState } from 'react';
import { KONAMI_CODE } from '../constants/roles';

type AdminUnlock = {
  /** Papel de administrador já está liberado? */
  unlocked: boolean;
};

/**
 * Chave secreta de administrador: digitar o Konami Code
 * (↑ ↑ ↓ ↓ ← → ← → B A) libera o papel `admin`.
 *
 * O hook devolve só o estado do desbloqueio. A visível confirmação dele já foi
 * um toast temporário, com um segundo estado e um `setTimeout` só para isso;
 * hoje o aviso é um bloco no fluxo que fica enquanto o desbloqueio durar, e o
 * temporizador saiu junto.
 */
export function useAdminUnlock(): AdminUnlock {
  const [unlocked, setUnlocked] = useState(false);
  const progress = useRef(0);

  useEffect(() => {
    if (unlocked) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const expected = KONAMI_CODE[progress.current];

      if (key === expected) {
        progress.current += 1;
      } else {
        // Reinicia; se a tecla já for o início da sequência, conta como passo 1.
        progress.current = key === KONAMI_CODE[0] ? 1 : 0;
      }

      if (progress.current === KONAMI_CODE.length) {
        progress.current = 0;
        setUnlocked(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unlocked]);

  return { unlocked };
}
