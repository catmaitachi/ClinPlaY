import type { CSSProperties, ReactNode } from 'react';
import styles from './AuthLayout.module.css';

type AuthLayoutProps = {
  /** Conteúdo do formulário (coluna esquerda / tela mobile). */
  children: ReactNode;
  /** Banner promocional (coluna direita, visível apenas no desktop). */
  banner?: ReactNode;
  /**
   * Largura máxima do conteúdo dentro do painel do formulário (px). A coluna em si
   * ocupa 40% da tela; este limite evita que os campos estiquem em telas largas.
   */
  contentWidth?: number;
};

/**
 * Layout base das telas de autenticação: no desktop ocupa a tela inteira, dividida em
 * formulário (40%) e banner (60%); no mobile vira coluna única.
 * A proporção é fixa entre as telas, então o banner permanece imóvel nas transições
 * (só o formulário e o texto do banner mudam).
 */
export function AuthLayout({ children, banner, contentWidth = 520 }: AuthLayoutProps) {
  const style = { '--content-width': `${contentWidth}px` } as CSSProperties;

  return (
    <div className={styles.page} style={style}>
      {/* Primeiro elemento focável da página: quem navega por teclado cai direto
          no formulário em vez de tabular pela ilustração do banner, que não tem
          nada acionável. Mesma peça da landing e das páginas de texto. */}
      <a href="#formulario" className="skip-link">
        Pular para o formulário
      </a>

      <div className={styles.card}>
        <section id="formulario" className={styles.formPanel}>
          <div className={styles.formInner}>{children}</div>
        </section>
        {banner && <aside className={styles.banner}>{banner}</aside>}
      </div>
    </div>
  );
}
