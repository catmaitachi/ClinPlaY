import type { CSSProperties } from 'react';
import styles from './TextoFlutuante.module.css';

type TextoFlutuanteProps = {
  /** O título inteiro, ou em partes quando um trecho tem estilo próprio. */
  partes: Array<string | { texto: string; className?: string }>;
  /** Toca ao montar, sem esperar a cena: o título das abas do painel. */
  aoMontar?: boolean;
};

/** Passo entre letras. Mais curto que o do original, a pedido (17/10/2026). */
const PASSO_MS = 14;
/** Teto do escalonamento: título longo não pode demorar mais que isto para fechar. */
const ESCALONAMENTO_MAX_MS = 300;

/**
 * Título cujas letras sobem flutuando quando a seção dele chega à tela,
 * esticadas na vertical e assentando com um leve passo além. Adaptado do Scroll
 * Float do React Bits (efeito `float`), mas pelo RELÓGIO e uma vez só: dispara
 * com o `data-entrou` da coreografia das cenas (`useCenas`), toca inteiro e o
 * título fica parado. Ligado à rolagem, como no original, o título ficava pela
 * metade enquanto a seção não subia o bastante, e isso foi recusado.
 *
 * Leitor de tela recebe o texto inteiro numa cópia escondida, e as letras soltas
 * ficam fora da árvore de acessibilidade.
 */
export function TextoFlutuante({ partes, aoMontar = false }: TextoFlutuanteProps) {
  const trechos = partes.map((p) => (typeof p === 'string' ? { texto: p } : p));
  const total = trechos.reduce((n, t) => n + Array.from(t.texto.replace(/\s/g, '')).length, 0);
  const passo = Math.min(PASSO_MS, ESCALONAMENTO_MAX_MS / Math.max(total, 1));
  let indice = 0;

  return (
    <>
      <span className="sr-only">{trechos.map((t) => t.texto).join('')}</span>
      <span className={styles.visual} data-ao-montar={aoMontar || undefined} aria-hidden="true">
        {trechos.map((trecho, i) => (
          <span key={i} className={trecho.className}>
            {trecho.texto.split(/(\s+)/).map((palavra, j) => {
              if (!palavra) return null;
              if (/^\s+$/.test(palavra)) return palavra;
              return (
                <span key={j} className={styles.palavra}>
                  {Array.from(palavra).map((letra, k) => {
                    const atraso = { '--atraso': `${Math.round(indice++ * passo)}ms` } as CSSProperties;
                    return (
                      <span key={k} className={styles.letra} style={atraso}>
                        {letra}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
}
