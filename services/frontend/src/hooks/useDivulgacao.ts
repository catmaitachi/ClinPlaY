import { useEffect, useId, useRef, useState } from 'react';

/**
 * Um gatilho que abre um bloco (divulgação, não `role="menu"`), com os três jeitos
 * de fechar que o menu do usuário já ensinou: Esc (o foco volta ao gatilho),
 * apontar fora (`pointerdown`, para o clique de baixo não chegar com o bloco
 * aberto) e a escolha de um item, que quem usa chama com `fechar`.
 */
export function useDivulgacao<G extends HTMLElement = HTMLButtonElement>() {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const areaRef = useRef<HTMLDivElement>(null);
  const gatilhoRef = useRef<G>(null);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAberto(false);
      gatilhoRef.current?.focus();
    };
    const aoApontar = (e: PointerEvent) => {
      if (!areaRef.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoApontar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoApontar);
    };
  }, [aberto]);

  return {
    aberto,
    alternar: () => setAberto((v) => !v),
    fechar: () => setAberto(false),
    areaRef,
    gatilho: { ref: gatilhoRef, 'aria-expanded': aberto, 'aria-controls': id },
    painel: { id, hidden: !aberto },
  };
}
