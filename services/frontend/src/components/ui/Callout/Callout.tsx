import type { HTMLAttributes, ReactNode } from 'react';
import { AlertIcon, CheckCircleIcon } from '../icons';
import styles from './Callout.module.css';

export type CalloutTom = 'info' | 'sucesso' | 'aviso' | 'erro';

type CalloutProps = HTMLAttributes<HTMLDivElement> & {
  tom?: CalloutTom;
  /** Ícone à esquerda. Sem ele, cada tom usa o seu padrão. */
  icone?: ReactNode;
  /**
   * Centraliza ícone e texto nos dois eixos.
   *
   * Só para mensagem curta, em que o bloco inteiro é o assunto. Em texto longo
   * o alinhamento à esquerda continua sendo o certo: linha centralizada é mais
   * difícil de ler, porque o olho perde a margem de retorno a cada quebra.
   */
  centralizado?: boolean;
  /** Primeira linha, em destaque. Opcional. */
  titulo?: string;
  children: ReactNode;
};

const PADRAO: Record<CalloutTom, ReactNode> = {
  info: <CheckCircleIcon size={18} />,
  sucesso: <CheckCircleIcon size={18} />,
  aviso: <AlertIcon size={18} />,
  erro: <AlertIcon size={18} />,
};

/**
 * Bloco de mensagem de estado: erro, aviso, confirmação ou explicação.
 *
 * Nas telas de conta o estado costuma SER o conteúdo principal ("o link
 * expirou", "o código foi enviado"), e por isso ele tem peça própria em vez de
 * um parágrafo colorido. O ícone comunica o tom antes de a frase ser lida.
 *
 * Quem usa decide a semântica: mensagem de erro que aparece depois de uma ação
 * deve vir com `role="alert"`, para o leitor de tela anunciar sem que o foco
 * precise sair do campo.
 */
export function Callout({
  tom = 'info',
  icone,
  titulo,
  centralizado,
  className,
  children,
  ...props
}: CalloutProps) {
  return (
    <div
      className={[styles.callout, styles[tom], centralizado && styles.centralizado, className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <span className={styles.icone} aria-hidden="true">
        {icone ?? PADRAO[tom]}
      </span>
      <div className={styles.conteudo}>
        {titulo && <strong className={styles.titulo}>{titulo}</strong>}
        {children}
      </div>
    </div>
  );
}
