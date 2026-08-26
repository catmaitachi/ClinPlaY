import type { CSSProperties, ReactNode } from 'react';
import { DotMesh } from '../../background/DotMesh';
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
 * formulário (40%) e banner (60%); no mobile vira coluna única com malha de pontos.
 * A proporção é fixa entre as telas, então o banner permanece imóvel nas transições
 * (só o formulário e o texto do banner mudam).
 */
export function AuthLayout({ children, banner, contentWidth = 520 }: AuthLayoutProps) {
  const style = { '--content-width': `${contentWidth}px` } as CSSProperties;

  return (
    <div className={styles.page} style={style}>
      <DotMesh
        className={styles.pageMesh}
        color="#12a97e"
        spacing={30}
        baseOpacity={0.09}
      />
      <div className={styles.card}>
        <section className={styles.formPanel}>
          <div className={styles.formInner}>{children}</div>
        </section>
        {banner && <aside className={styles.banner}>{banner}</aside>}
      </div>
    </div>
  );
}
