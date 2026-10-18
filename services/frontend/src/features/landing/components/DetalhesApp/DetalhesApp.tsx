import { PlayMark } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './DetalhesApp.module.css';

/**
 * A vitrine do profissional sem aparelho (17/10/2026): três detalhes do app,
 * soltos e flutuando sobre a faixa verde, um para cada item da lista ao lado.
 * O exercício como ele é prescrito, o retorno que chega depois da execução e o
 * modo seguro escondendo o nome do paciente.
 *
 * É ilustração: o texto da seção já diz o mesmo, então a peça inteira fica fora
 * da árvore de acessibilidade. Os dados são de exemplo, sem número agregado.
 */
export function DetalhesApp() {
  return (
    <div className={styles.cena} aria-hidden="true">
      <div className={`${styles.cartao} ${styles.exercicio}`}>
        <div className={styles.video}>
          <span className={styles.play}>
            <PlayMark size={18} />
          </span>
          <span className={styles.duracao}>0:42</span>
        </div>
        <p className={styles.rotulo}>Exercício prescrito</p>
        <p className={styles.titulo}>Elevação frontal</p>
        <dl className={styles.dose}>
          <div>
            <dt>Séries</dt>
            <dd>3 × 12</dd>
          </div>
          <div>
            <dt>Carga</dt>
            <dd>2 kg</dd>
          </div>
        </dl>
        <p className={styles.obs}>Subir só até a linha do ombro.</p>
      </div>

      <div className={`${styles.cartao} ${styles.retorno}`}>
        <div className={styles.quem}>
          <span className={styles.avatar}>AS</span>
          <div>
            <p className={styles.nome}>Ana Souza</p>
            <p className={styles.quando}>concluiu agora</p>
          </div>
        </div>
        <p className={styles.estrelas}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Simbolo key={n} nome="star" cheio={n <= 4} />
          ))}
        </p>
        <p className={styles.comentario}>“Doeu menos que ontem.”</p>
      </div>

      <div className={`${styles.cartao} ${styles.seguro}`}>
        <div className={styles.seguroTopo}>
          <Simbolo nome="visibility_off" />
          <span>Modo seguro</span>
          <span className={styles.chave} />
        </div>
        <div className={styles.quem}>
          <span className={`${styles.avatar} ${styles.avatarOculto}`} />
          <div>
            <p className={styles.mascarado}>A•• S••••</p>
            <p className={styles.quando}>Ombro direito</p>
          </div>
        </div>
      </div>
    </div>
  );
}
