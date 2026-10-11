import styles from '../../clinica.module.css';

type PessoaProps = { nome: string; detalhe?: string | null; avatar?: string | null };

/** Avatar, nome e uma linha de detalhe. Sem foto, a inicial: o círculo nunca fica vazio. */
export function Pessoa({ nome, detalhe, avatar }: PessoaProps) {
  return (
    <span className={styles.pessoa}>
      <span className={styles.avatar} aria-hidden="true">
        {avatar ? <img src={avatar} alt="" width={40} height={40} loading="lazy" /> : nome.trim().charAt(0).toUpperCase()}
      </span>
      <span>
        <span className={styles.nome}>{nome}</span>
        {detalhe && <span className={styles.email}>{detalhe}</span>}
      </span>
    </span>
  );
}
