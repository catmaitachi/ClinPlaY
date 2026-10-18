import { BarraDaAba } from '../../components/BarraDaAba/BarraDaAba';
import { TrilhoAoVivo } from '../../components/TrilhoAoVivo/TrilhoAoVivo';
import styles from '../secoes.module.css';

/** O trilho ao vivo como tela: no celular é a aba "Ao vivo"; no desktop o mesmo conteúdo já fica à direita. */
export function AoVivoPage() {
  return (
    <div className={styles.pagina}>
      <BarraDaAba titulo="Ao vivo" />
      <TrilhoAoVivo />
    </div>
  );
}
