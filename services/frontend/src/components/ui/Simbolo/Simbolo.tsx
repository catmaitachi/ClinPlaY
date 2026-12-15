import type { CSSProperties } from 'react';
import type { NomeSimbolo } from './nomes';
import styles from './Simbolo.module.css';

/**
 * Nomes dos ícones que a folha de fonte carrega, em `nomes.ts`. A folha do Google
 * é pedida com `icon_names=` (ver `index.html`) e só traz ESTES glifos: ícone fora
 * da lista aparece como o nome escrito. Ao usar um novo, acrescente lá E no
 * `index.html` (em ordem alfabética, que é como o Google exige).
 */
export type { NomeSimbolo };

type SimboloProps = {
  nome: NomeSimbolo;
  /** Tamanho em rem; o padrão acompanha a fonte do texto em volta. */
  tamanho?: number;
  /** Preenchido (1) ou contorno (0). */
  cheio?: boolean;
  className?: string;
};

/** Ícone do Material Symbols Rounded (Material 3). Sempre decorativo. */
export function Simbolo({ nome, tamanho, cheio = false, className }: SimboloProps) {
  const estilo = { '--simbolo-tam': tamanho ? `${tamanho}rem` : undefined, '--simbolo-cheio': cheio ? 1 : 0 } as CSSProperties;
  return (
    <span className={[styles.simbolo, className].filter(Boolean).join(' ')} style={estilo} aria-hidden="true">
      {nome}
    </span>
  );
}
