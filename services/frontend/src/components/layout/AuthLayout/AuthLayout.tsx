import type { CSSProperties, ReactNode } from 'react';
import { DotMesh } from '../../background/DotMesh';
import styles from './AuthLayout.module.css';

type AuthLayoutProps = {
  /** Conteúdo do formulário (coluna esquerda / tela mobile). */
  children: ReactNode;
  /** Banner promocional (coluna direita, visível apenas no desktop). */
  banner?: ReactNode;
  /** Largura do painel de formulário no desktop (px). Padrão 600 (split 50/50). */
  formWidth?: number;
};

/**
 * Layout base das telas de autenticação: split-screen no desktop
 * (formulário + banner) e coluna única com malha de pontos no mobile.
 * A largura do split é padronizada entre as telas, então o banner permanece
 * imóvel nas transições (só o formulário e o texto do banner mudam).
 */
export function AuthLayout({ children, banner, formWidth = 600 }: AuthLayoutProps) {
  const style = { '--form-width': `${formWidth}px` } as CSSProperties;

  return (
    <div className={styles.page}>
      <DotMesh
        className={styles.pageMesh}
        color="#12a97e"
        spacing={30}
        baseOpacity={0.09}
      />
      <div className={styles.card} style={style}>
        <section className={styles.formPanel}>{children}</section>
        {banner && <aside className={styles.banner}>{banner}</aside>}
      </div>
    </div>
  );
}
