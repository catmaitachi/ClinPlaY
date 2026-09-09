import type { ReactNode } from 'react';
import { useId } from 'react';
import styles from './SecaoPerfil.module.css';

type SecaoPerfilProps = {
  titulo: string;
  /** Ícone do assunto, à esquerda do título. Ancora a seção na varredura vertical. */
  icone: ReactNode;
  /** Ação da seção (editar, trocar senha). Fica no índice, junto do assunto. */
  acao?: ReactNode;
  children: ReactNode;
};

/**
 * Uma seção do perfil: rótulo à esquerda, conteúdo à direita.
 *
 * O cabeçalho é ícone e título, lado a lado, nos dois arranjos. Houve um
 * subtítulo por seção; ele saiu porque não sobreviveu ao próprio teste: o título
 * já diz do que a seção trata, e a linha extra existia para dar corpo à coluna do
 * índice, ou seja, para preencher espaço. Texto que existe para ocupar espaço é
 * texto que o leitor aprende a pular.
 *
 * Ver o cabeçalho do CSS para o porquê do arranjo. Aqui só a parte de
 * acessibilidade: a `<section>` é nomeada pelo próprio título por
 * `aria-labelledby`, com id gerado, para que a lista de landmarks do leitor de
 * tela diga "região Dados pessoais" em vez de "região" três vezes seguidas.
 */
export function SecaoPerfil({ titulo, icone, acao, children }: SecaoPerfilProps) {
  const idTitulo = useId();

  return (
    <section className={styles.secao} aria-labelledby={idTitulo}>
      <div className={styles.indice}>
        {/* Decorativo: o título já diz o assunto, e anunciá-lo duas vezes só
            atrapalha quem ouve a página. A POSIÇÃO dele muda com o arranjo: acima
            do título na coluna do desktop, onde o olho percorre a vertical, e ao
            lado dele no mobile, onde o índice vira o cabeçalho da seção. */}
        <span className={styles.icone} aria-hidden="true">
          {icone}
        </span>

        {/* A listra: divisória da seção, de pé, ao lado do nome.
            Empilhado, o fio horizontal entre seções fica longe do título e o
            cabeçalho passa a flutuar entre dois blocos de conteúdo sem dizer a
            qual pertence. A listra resolve isso na altura em que o olho está.
            No desktop ela some e quem faz esse trabalho é o fio de ligação que
            desce do ícone até a seção seguinte. Puramente visual, então
            `aria-hidden`. */}
        <span className={styles.listra} aria-hidden="true" />

        <h2 id={idTitulo} className={styles.titulo}>
          {titulo}
        </h2>
        {acao && <div className={styles.acao}>{acao}</div>}
      </div>

      <div className={styles.conteudo}>{children}</div>
    </section>
  );
}
