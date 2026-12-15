import { iniciais } from '../../pages/iniciais';
import styles from './RetratoDoPaciente.module.css';

/**
 * O que vai dentro do círculo do paciente: a foto, quando ele tem uma e o
 * servidor a mandou, ou as iniciais. Com o modo seguro ligado o servidor não
 * manda a foto (IDE-18), e o círculo cai nas iniciais sozinho. Decorativo: o
 * nome está sempre escrito ao lado.
 */
export function RetratoDoPaciente({ nome, avatar }: { nome: string; avatar: string | null }) {
  return avatar ? <img className={styles.foto} src={avatar} alt="" width={40} height={40} loading="lazy" decoding="async" /> : iniciais(nome);
}
