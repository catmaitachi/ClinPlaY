import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  /** Reduz o padding vertical (uso em desktop). */
  compact?: boolean;
};

/** Botão base ClinPlay com a assinatura neo-brutalista (borda inferior + press). */
export function Button({
  variant = 'primary',
  compact = false,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [styles.btn, styles[variant], compact && styles.compact, className]
    .filter(Boolean)
    .join(' ');

  return <button type={type} className={classes} {...props} />;
}
