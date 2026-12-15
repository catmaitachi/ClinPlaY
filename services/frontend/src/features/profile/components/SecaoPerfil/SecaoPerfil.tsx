import type { ReactNode } from 'react';
import { useId } from 'react';
import styles from './SecaoPerfil.module.css';

type SecaoPerfilProps = {
  titulo: string;
  /** Ícone do assunto, num disco à esquerda do título. */
  icone: ReactNode;
  /** Ação da seção (editar, trocar senha). Fica na linha do título, à direita. */
  acao?: ReactNode;
  /** `perigo` pinta o cartão inteiro com a moldura vermelha: só a zona de risco. */
  tom?: 'perigo';
  children: ReactNode;
};

/**
 * Uma seção do perfil, num cartão branco (22/10/2026): o cabeçalho com o ícone num
 * disco, o título e a ação; o conteúdo embaixo. É o "quadro de leitura" do resto do
 * site (o painel e as telas do paciente), no lugar do índice à esquerda de antes.
 *
 * A `<section>` é nomeada pelo próprio título por `aria-labelledby`, com id gerado,
 * para que a lista de landmarks do leitor de tela diga "região Dados pessoais" em
 * vez de "região" várias vezes seguidas.
 */
export function SecaoPerfil({ titulo, icone, acao, tom, children }: SecaoPerfilProps) {
  const idTitulo = useId();

  return (
    <section className={styles.secao} data-tom={tom} aria-labelledby={idTitulo}>
      <div className={styles.cabeca}>
        {/* Decorativo: o título já diz o assunto. */}
        <span className={styles.icone} aria-hidden="true">
          {icone}
        </span>
        <h2 id={idTitulo} className={styles.titulo}>
          {titulo}
        </h2>
        {acao && <div className={styles.acao}>{acao}</div>}
      </div>

      <div className={styles.conteudo}>{children}</div>
    </section>
  );
}
