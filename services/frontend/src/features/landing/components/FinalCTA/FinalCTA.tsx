import { DotMesh } from '../../../../components/background/DotMesh/DotMesh';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import styles from './FinalCTA.module.css';

/**
 * Chamada final: o mesmo bloco verde com malha de pontos que abre as telas de
 * login e cadastro.
 *
 * Reaproveitar aqui a estética do banner de autenticação não é economia de
 * trabalho: é o que faz a landing e o app parecerem o mesmo produto. Quem clica
 * em "criar conta" cai numa tela que já viu.
 *
 * A malha ondula devagar e acende sob o ponteiro. O bloco fica no fim de uma
 * página longa, e a diferença entre um retângulo de cor parado e uma superfície
 * que responde é o que faz o último convite parecer vivo. Ela não sustenta
 * contraste de nada: o texto se apoia no gradiente, e a malha está a 14% de
 * opacidade por cima dele. Custo medido no pacote inicial: 1 kB gzip.
 */
export function FinalCTA() {
  return (
    <section className={styles.wrapper} aria-labelledby="cta-titulo">
      <div className={styles.bloco}>
        <DotMesh className={styles.malha} cor="#ffffff" espacamento={26} opacidadeBase={0.14} />
        <div className={styles.conteudo}>
          <h2 id="cta-titulo" className={styles.titulo}>
            Comece o próximo tratamento na ClinPlaY
          </h2>
          <p className={styles.texto}>
            Criar a conta leva um minuto. Paciente, fisioterapeuta ou clínica, o caminho
            é o mesmo daqui.
          </p>

          <div className={styles.acoes}>
            <ButtonLink href="#comecar" variant="accent" size="lg" inline>
              <PlayMark size={16} aria-hidden="true" />
              Criar conta grátis
            </ButtonLink>
            <ButtonLink href="#entrar" variant="ghostDark" size="lg" inline>
              Já tenho conta
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
