import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './Button.module.css';

export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'neu'
  | 'secondary'
  | 'ghost'
  | 'ghostDark'
  | 'link'
  | 'onColor'
  | 'float';
export type ButtonSize = 'sm' | 'md' | 'lg';

type EstiloProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Reduz o padding vertical (uso em desktop nos formulários). */
  compact?: boolean;
  /** Largura só do conteúdo. O padrão é 100% — ver comentário no CSS. */
  inline?: boolean;
  className?: string;
  children?: ReactNode;
};

function classes({ variant = 'primary', size = 'md', compact, inline, className }: EstiloProps) {
  return [
    styles.btn,
    styles[variant],
    size !== 'md' && styles[size],
    compact && styles.compact,
    inline && styles.inline,
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & EstiloProps;

/** Botão base ClinPlaY. Ação que acontece na página (submit, abrir, alternar). */
export function Button({
  variant,
  size,
  compact,
  inline,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classes({ variant, size, compact, inline, className })}
      {...props}
    />
  );
}

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  EstiloProps & {
    /** Rota interna. Use `href` para destino externo. */
    to?: string;
    /**
     * Estado da navegação (o `state` do React Router), só com `to`. Serve para levar
     * à próxima tela um dado que ela não conseguiria buscar sozinha, como o paciente já
     * escolhido no atalho "Novo tratamento".
     */
    state?: unknown;
  };

/**
 * A mesma aparência do botão, mas para NAVEGAR.
 *
 * Existe separado de propósito: um `<button onClick={navigate}>` não abre em
 * nova aba, não aparece no menu de contexto e é anunciado como botão por leitor
 * de tela quando na verdade leva a outro lugar. Quem navega é `<a>`/`<Link>`.
 */
export function ButtonLink({
  variant,
  size,
  compact,
  inline,
  className,
  to,
  state,
  ...props
}: ButtonLinkProps) {
  const cls = classes({ variant, size, compact, inline, className });

  if (to) {
    return <Link to={to} state={state} className={cls} {...props} />;
  }
  return <a className={cls} {...props} />;
}
