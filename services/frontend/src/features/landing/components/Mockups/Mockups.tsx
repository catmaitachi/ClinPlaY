import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { CheckCircleIcon } from '../../../../components/ui/icons';
import type { TipoMock } from '../../content';
import { TelaDoPainel } from '../TelaDoPainel/TelaDoPainel';
import styles from './Mockups.module.css';

/**
 * Mocks das telas do produto.
 *
 * Servem de conteúdo das seções enquanto os GIFs das funcionalidades não
 * existem. São HTML e CSS — não imagem — o que significa peso zero de download,
 * nitidez em qualquer densidade de tela e cor vinda dos mesmos tokens do app.
 *
 * Todos são `aria-hidden` na moldura que os envolve: são ilustração do que o
 * texto ao lado já diz, e repeti-los no leitor de tela só faria barulho.
 * Quando um GIF real entrar em `content.ts`, o mock some sozinho.
 *
 * O mini-jogo e a sequência não têm mock: o paciente joga o `JogoIsometria` de
 * verdade, e os mocks que só o ilustravam saíram com ele (17/10/2026).
 */

function MockTratamento() {
  return (
    <div className={styles.tela}>
      <div className={styles.linhaTopo}>
        <div>
          <p className={styles.rotulo}>Tratamento</p>
          <p className={styles.titulo}>Ombro direito, pós-cirúrgico</p>
        </div>
        <span className={styles.chip}>Semana 3</span>
      </div>

      <div className={styles.progresso}>
        <div className={styles.progressoBarra}>
          <span className={styles.progressoPreenchido} />
        </div>
        <span className={styles.progressoValor}>68%</span>
      </div>

      {/* O retorno que o profissional recebe é o assunto da vitrine, então vem
          antes da lista: a tela é baixa, e o que fica embaixo é o que o
          aparelho corta. */}
      <div className={styles.retorno}>
        <p className={styles.rotulo}>Última execução</p>
        <p className={styles.retornoNota}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Simbolo key={n} nome="star" cheio={n <= 4} />
          ))}
        </p>
        <p className={styles.retornoTexto}>“Doeu menos que ontem.”</p>
      </div>

      <ul className={styles.lista}>
        {[
          ['Elevação frontal', '3 × 12'],
          ['Rotação externa', '3 × 15'],
          ['Isometria', '4 × 30s'],
        ].map(([nome, dose], i) => (
          <li key={nome} className={styles.item}>
            <CheckCircleIcon size={18} className={i < 2 ? styles.feito : styles.pendente} />
            <span className={styles.itemNome}>{nome}</span>
            <span className={styles.itemDose}>{dose}</span>
          </li>
        ))}
      </ul>

    </div>
  );
}

const MOCKS: Record<TipoMock, () => React.JSX.Element> = {
  tratamento: MockTratamento,
  /* O painel do profissional de verdade, em tamanho real e encolhido. */
  painel: TelaDoPainel,
};

export function Mockup({ tipo }: { tipo: TipoMock }) {
  const Componente = MOCKS[tipo];
  return <Componente />;
}
