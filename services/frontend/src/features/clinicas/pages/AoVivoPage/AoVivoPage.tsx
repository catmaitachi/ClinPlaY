import { TrilhoAoVivo } from '../../components/TrilhoAoVivo/TrilhoAoVivo';
import styles from '../secoes.module.css';

/** O trilho ao vivo como tela: no celular é a aba "Ao vivo"; no desktop o mesmo conteúdo já fica à direita. */
export function AoVivoPage() {
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Ao vivo</h1>
      </header>
      <TrilhoAoVivo />
    </div>
  );
}
