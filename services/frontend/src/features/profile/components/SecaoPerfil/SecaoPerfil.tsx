import type { ReactNode } from 'react';
import { useId } from 'react';
import styles from './SecaoPerfil.module.css';

type SecaoPerfilProps = {
  titulo: string;
  /** Uma linha dizendo do que a seção trata. Vira o índice ao lado do conteúdo. */
  descricao: string;
  /** Ação da seção (editar, trocar senha). Fica no índice, junto do assunto. */
  acao?: ReactNode;
  children: ReactNode;
};

/**
 * Uma seção do perfil: rótulo à esquerda, conteúdo à direita.
 *
 * Ver o cabeçalho do CSS para o porquê do arranjo. Aqui só a parte de
 * acessibilidade: a `<section>` é nomeada pelo próprio título por
 * `aria-labelledby`, com id gerado, para que a lista de landmarks do leitor de
 * tela diga "região Dados pessoais" em vez de "região" três vezes seguidas.
 */
export function SecaoPerfil({ titulo, descricao, acao, children }: SecaoPerfilProps) {
  const idTitulo = useId();

  return (
    <section className={styles.secao} aria-labelledby={idTitulo}>
      <div className={styles.indice}>
        <h2 id={idTitulo} className={styles.titulo}>
          {titulo}
        </h2>
        <p className={styles.descricao}>{descricao}</p>
        {acao}
      </div>

      <div className={styles.conteudo}>{children}</div>
    </section>
  );
}
