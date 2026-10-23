import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { duracaoAproximada, quandoLibera, resumoParaOPaciente } from '../../formato';
import { caminhoDaExecucao } from '../../rotas';
import type { PrescricaoDto, ResumoDoAcompanhamento } from '../../types';
import styles from './ItemDoDia.module.css';

type ItemDoDiaProps = {
  prescricao: PrescricaoDto;
  acompanhamento: ResumoDoAcompanhamento;
  /** `destaque`: o exercício de agora, cartão com a tecla 3D. `linha`: os demais. `feito`: já feito hoje. */
  forma: 'destaque' | 'linha' | 'feito';
  /** O prazo de vários dias acaba hoje. */
  ultimoDia: boolean;
  /** Acabou de ser feito: fica marcado até a próxima vez que o início aparecer. */
  recente?: boolean;
  hoje: string;
};

/**
 * Um exercício do dia. O de agora é um cartão branco com a tecla 3D "Começar" na
 * largura toda (é o alvo da tela); os outros são linhas grandes, inteiras
 * clicáveis (o relevo e o hover só existem porque levam a algum lugar); o já feito
 * hoje desce para o fim, plano, com o carimbo e quando volta a liberar.
 */
export function ItemDoDia({ prescricao, acompanhamento, forma, ultimoDia, recente = false, hoje }: ItemDoDiaProps) {
  const minijogo = metadadosDe(prescricao.minijogo);
  const destino = caminhoDaExecucao(acompanhamento.id, prescricao.id);
  const pendente = prescricao.estado.feedbackPendente;

  /* "Último dia" é urgência, não recompensa: etiqueta neutra com relógio. O
     dourado da tela fica na cartela (a chama e o anel de hoje). */
  const etiqueta = pendente ? (
    <span className={styles.etiqueta} data-tom="atencao">
      <Simbolo nome="chat" tamanho={1} />
      Conte como foi
    </span>
  ) : ultimoDia ? (
    <span className={styles.etiqueta} data-tom="ultimo">
      <Simbolo nome="schedule" tamanho={1} />
      Último dia
    </span>
  ) : null;

  if (forma === 'feito') {
    return (
      <div className={styles.feito} data-recente={recente || undefined}>
        <span className={styles.carimbo} aria-hidden="true">
          <Simbolo nome="check" tamanho={1.2} />
        </span>
        <span className={styles.texto}>
          <span className={styles.nomeLinha}>{prescricao.exercicio.nome}</span>
          <span className={styles.origem}>
            {recente ? <strong className={styles.agora}>Feito agora</strong> : <span>Feito hoje</span>}
            {prescricao.estado.proximaLiberacao && <span>Libera {quandoLibera(prescricao.estado.proximaLiberacao, hoje)}</span>}
          </span>
        </span>
      </div>
    );
  }

  if (forma === 'destaque') {
    return (
      <article className={styles.destaque}>
        <div className={styles.cabeca}>
          <div className={styles.quem}>
            <h3 className={styles.nome}>{prescricao.exercicio.nome}</h3>
            <p className={styles.origem}>
              <span>{acompanhamento.clinica.nome}</span>
              <span>{acompanhamento.titulo}</span>
            </p>
          </div>
          {/* Com feedback pendente a tecla já diz "Contar como foi": a etiqueta repetiria. */}
          {!pendente && etiqueta}
        </div>

        {prescricao.objetivo && <p className={styles.objetivo}>{prescricao.objetivo}</p>}

        <ul className={styles.dados}>
          <li>
            <Simbolo nome="sports_esports" tamanho={1.5} />
            Jogo {minijogo?.nome}
          </li>
          <li>
            <Simbolo nome="repeat" tamanho={1.5} />
            {resumoParaOPaciente(prescricao.config)}
          </li>
          <li>
            <Simbolo nome="schedule" tamanho={1.5} />
            {duracaoAproximada(prescricao.config)}
          </li>
        </ul>

        <ButtonLink to={destino} variant="primary" size="lg">
          {/* O triângulo começa um exercício; contar como foi é outra ação. */}
          {pendente ? <Simbolo nome="chat" tamanho={1.25} /> : <PlayMark size={18} aria-hidden="true" />}
          {pendente ? 'Contar como foi' : 'Começar'}
        </ButtonLink>
      </article>
    );
  }

  return (
    <Link to={destino} className={styles.linha}>
      <span className={styles.play} aria-hidden="true">
        {pendente ? <Simbolo nome="chat" tamanho={1.25} /> : <PlayMark size={16} />}
      </span>
      <span className={styles.texto}>
        <span className={styles.nomeLinha}>{prescricao.exercicio.nome}</span>
        <span className={styles.origem}>
          <span>{acompanhamento.clinica.nome}</span>
          <span className={styles.duracao}>{duracaoAproximada(prescricao.config)}</span>
        </span>
        {etiqueta}
      </span>
      <Simbolo nome="chevron_right" tamanho={1.5} className={styles.seta} />
    </Link>
  );
}
