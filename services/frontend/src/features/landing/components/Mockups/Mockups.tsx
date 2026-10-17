import { CheckCircleIcon, PlayMark, StreakIcon } from '../../../../components/ui/icons';
import type { TipoMock } from '../../content';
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

      <ul className={styles.lista}>
        {[
          ['Elevação frontal assistida', '3 × 12'],
          ['Rotação externa com faixa', '3 × 15'],
          ['Isometria de deltoide', '4 × 30s'],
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

function MockJogo() {
  return (
    <div className={`${styles.tela} ${styles.telaJogo}`}>
      <div className={styles.linhaTopo}>
        <p className={styles.titulo}>Rotação externa</p>
        <span className={styles.chipDourado}>Série 2 de 3</span>
      </div>

      <div className={styles.arena}>
        <span className={styles.alvoExterno} />
        <span className={styles.alvoMedio} />
        <span className={styles.alvoInterno}>
          <PlayMark size={22} />
        </span>
        <span className={styles.trilhaMovimento} />
      </div>

      <div className={styles.rodapeJogo}>
        <div>
          <p className={styles.rotulo}>Precisão</p>
          <p className={styles.metrica}>92%</p>
        </div>
        <div className={styles.notas}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={n <= 4 ? styles.estrelaCheia : styles.estrelaVazia} />
          ))}
        </div>
      </div>
    </div>
  );
}

function MockSequencia() {
  /* 28 dias; o dia 25 é hoje. Os 12 últimos acesos são a corrente do número
     no topo, e os dois depois de hoje ficam vazios: mock que diz 12 e mostra 5
     desmente a própria seção sobre constância. */
  const feitos = new Set([2, 3, 4, 8, 9, 10, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);

  return (
    <div className={styles.tela}>
      <div className={styles.streakTopo}>
        <StreakIcon size={30} className={styles.streakIcone} />
        <div>
          <p className={styles.streakNumero}>12</p>
          <p className={styles.rotulo}>dias seguidos</p>
        </div>
      </div>

      <div className={styles.calendario}>
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className={feitos.has(i) ? styles.diaFeito : styles.diaVazio} />
        ))}
      </div>

      <p className={styles.legenda}>Novembro: 18 de 28 dias com exercício concluído</p>
    </div>
  );
}

function MockPainel() {
  const barras = [42, 68, 55, 81, 74, 92, 88];

  return (
    <div className={styles.tela}>
      {/* Os indicadores mostram a FORMA do painel, não números.
          A regra do projeto é que nenhuma métrica de resultado seja inventada, e
          este mock a violava por dentro: "76% de adesão média" numa tela de
          clínica lê como afirmação do produto para quem passa os olhos, e adesão
          é exatamente o que o ClinPlaY ainda não mede. Num site de saúde, o
          número fabricado morre na primeira pergunta do cliente.

          A barra no lugar do valor comunica "aqui vai um indicador" sem afirmar
          qual, que é tudo o que um exemplo de tela precisa fazer. Quando houver
          dado real, ele entra aqui e em `content.ts`. */}
      <div className={styles.kpis}>
        {['Pacientes ativos', 'Adesão média', 'Tratamentos'].map((rotulo) => (
          <div key={rotulo} className={styles.kpi}>
            <p className={styles.rotulo}>{rotulo}</p>
            <span className={styles.kpiVazio} />
          </div>
        ))}
      </div>

      <div className={styles.grafico}>
        {barras.map((altura, i) => (
          <span key={i} className={styles.barra} style={{ height: `${altura}%` }} />
        ))}
      </div>
    </div>
  );
}

const MOCKS: Record<TipoMock, () => React.JSX.Element> = {
  tratamento: MockTratamento,
  jogo: MockJogo,
  sequencia: MockSequencia,
  painel: MockPainel,
};

export function Mockup({ tipo }: { tipo: TipoMock }) {
  const Componente = MOCKS[tipo];
  return <Componente />;
}
