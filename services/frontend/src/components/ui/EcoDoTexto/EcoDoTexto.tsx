import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import styles from './EcoDoTexto.module.css';

type Campo = HTMLInputElement | HTMLTextAreaElement;

type EcoDoTextoProps = {
  alvo: RefObject<Campo | null>;
  /** O valor controlado, quando há: muda por fora (limpar a busca) e o eco acompanha. */
  valor?: unknown;
  multilinha?: boolean;
};

/** Propriedades que fazem o texto do eco cair exatamente sobre o do campo. */
const COPIADAS = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'textAlign', 'textIndent'] as const;

/**
 * As letras digitadas sobem de baixo para cima, com o gesto do título da landing
 * (`flutuar`, mais curto). Um campo nativo não anima letra por letra, então o
 * campo fica com o texto transparente (o cursor e a seleção continuam dele) e
 * este eco, por cima e sem receber ponteiro, desenha as mesmas letras no mesmo
 * lugar: só a que acabou de entrar anima. O eco copia a caixa e a tipografia do
 * campo e acompanha a rolagem dele.
 *
 * Fica de fora com menos movimento pedido (o campo volta ao normal) e quando o
 * navegador preenche sozinho (`:autofill`), porque aí o valor pode não estar
 * legível para o script.
 */
export function EcoDoTexto({ alvo, valor, multilinha = false }: EcoDoTextoProps) {
  const reduzir = usePrefersReducedMotion();
  const ecoRef = useRef<HTMLSpanElement>(null);
  const textoRef = useRef<HTMLSpanElement>(null);
  // `antes` é quantas letras havia: as que passam disso acabaram de entrar e sobem.
  const [{ texto, antes }, setEstado] = useState({ texto: '', antes: 0 });
  const setTexto = (novo: string) => setEstado((e) => (e.texto === novo ? e : { texto: novo, antes: e.texto.length }));

  // Liga o campo ao eco: texto transparente enquanto o eco existir.
  useLayoutEffect(() => {
    const campo = alvo.current;
    if (!campo || reduzir) return;
    campo.dataset.eco = '';
    setTexto(campo.value);
    return () => {
      delete campo.dataset.eco;
    };
  }, [alvo, reduzir]);

  // Valor controlado que mudou por fora.
  useEffect(() => {
    const campo = alvo.current;
    if (campo && !reduzir) setTexto(campo.value);
  }, [alvo, valor, reduzir]);

  // Digitação, caixa e rolagem.
  useEffect(() => {
    const campo = alvo.current;
    const eco = ecoRef.current;
    if (!campo || !eco || reduzir) return;
    const medir = () => {
      const estilo = getComputedStyle(campo);
      for (const p of COPIADAS) eco.style[p] = estilo[p];
      eco.style.left = `${campo.offsetLeft + campo.clientLeft}px`;
      eco.style.top = `${campo.offsetTop + campo.clientTop}px`;
      eco.style.width = `${campo.clientWidth}px`;
      eco.style.height = `${campo.clientHeight}px`;
    };
    const rolar = () => {
      if (textoRef.current) textoRef.current.style.transform = `translate(${-campo.scrollLeft}px, ${-campo.scrollTop}px)`;
    };
    const digitar = () => {
      setTexto(campo.value);
      requestAnimationFrame(rolar);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(campo);
    campo.addEventListener('input', digitar);
    campo.addEventListener('scroll', rolar);
    campo.addEventListener('keyup', rolar);
    campo.addEventListener('click', rolar);
    return () => {
      observador.disconnect();
      campo.removeEventListener('input', digitar);
      campo.removeEventListener('scroll', rolar);
      campo.removeEventListener('keyup', rolar);
      campo.removeEventListener('click', rolar);
    };
  }, [alvo, reduzir]);

  if (reduzir) return null;
  const letras = Array.from(texto);
  return (
    <span ref={ecoRef} className={styles.eco} data-multilinha={multilinha || undefined} aria-hidden="true">
      <span ref={textoRef} className={styles.texto}>
        {letras.map((letra, i) => (
          <span key={i} className={i >= antes ? styles.nova : undefined}>
            {letra}
          </span>
        ))}
      </span>
    </span>
  );
}
