import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../Simbolo/Simbolo';
import styles from './Pilula.module.css';

type PilulaProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icone: NomeSimbolo;
  children: ReactNode;
  /** Perigo muda só a tinta: a peça continua a mesma das irmãs. */
  tom?: 'perigo';
};

/**
 * A ação de apoio de uma tela: pílula em relevo discreto, com ícone, que afunda
 * no toque. É o "botão de verdade" ao lado de um título ou de uma barra (Ajustar,
 * Convidar, Novo acompanhamento); a tecla 3D fica para a confirmação.
 */
export function Pilula({ icone, children, tom, className, type = 'button', ...props }: PilulaProps) {
  return (
    <button type={type} className={[styles.pilula, className].filter(Boolean).join(' ')} data-tom={tom} {...props}>
      <Simbolo nome={icone} tamanho={1.05} className={styles.icone} />
      {children}
    </button>
  );
}

type PilulaLinkProps = { icone: NomeSimbolo; to: string; children: ReactNode; tom?: 'perigo'; className?: string };

/**
 * A mesma pílula quando o gesto é NAVEGAR (levar à rescisão, a um detalhe): um `<Link>`,
 * que abre em nova aba e é anunciado como link, com a cara do botão de apoio.
 */
export function PilulaLink({ icone, to, children, tom, className }: PilulaLinkProps) {
  return (
    <Link to={to} className={[styles.pilula, className].filter(Boolean).join(' ')} data-tom={tom}>
      <Simbolo nome={icone} tamanho={1.05} className={styles.icone} />
      {children}
    </Link>
  );
}
