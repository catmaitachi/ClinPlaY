import { useEffect, useRef, useState } from 'react';
import { KONAMI_CODE } from '../constants/roles';

type AdminUnlock = {
  /** Papel de administrador já está liberado? */
  unlocked: boolean;
  /** Toast "modo administrador desbloqueado" visível? */
  toastVisible: boolean;
};

/**
 * Chave secreta de administrador: digitar o Konami Code
 * (↑ ↑ ↓ ↓ ← → ← → B A) libera o papel `admin` e mostra um toast temporário.
 */
export function useAdminUnlock(): AdminUnlock {
  const [unlocked, setUnlocked] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const progress = useRef(0);

  useEffect(() => {
    if (unlocked) return;

    let toastTimer: ReturnType<typeof setTimeout> | null = null;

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
        setToastVisible(true);
        toastTimer = setTimeout(() => setToastVisible(false), 2800);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (toastTimer) clearTimeout(toastTimer);
    };
  }, [unlocked]);

  return { unlocked, toastVisible };
}
