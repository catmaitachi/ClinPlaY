import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { duracaoAproximada, quandoLibera, resumoDaConfig } from '../../formato';
import { caminhoDaExecucao } from '../../rotas';
import type { PrescricaoDto, ResumoDoAcompanhamento } from '../../types';
import styles from './ItemDoDia.module.css';

type ItemDoDiaProps = {
  prescricao: PrescricaoDto;
  acompanhamento: ResumoDoAcompanhamento;
  /** `destaque`: o exercício da vez, placa com a tecla 3D. `linha`: os demais. `feito`: já feito hoje. */
  forma: 'destaque' | 'linha' | 'feito';
  /** O prazo de vários dias acaba hoje. */
  ultimoDia: boolean;
  /** Acabou de ser feito: fica marcado até a próxima vez que o início aparecer. */
  recente?: boolean;
  hoje: string;
};

/**
 * Um exercício do dia. O da vez é uma placa com a tecla 3D "Fazer agora"; os
 * outros são linhas inteiras clicáveis (o relevo e o hover só existem porque
 * levam a algum lugar); o já feito hoje desce para o fim, plano, com a marca de
 * feito e quando volta a liberar.
 */
export function ItemDoDia({ prescricao, acompanhamento, forma, ultimoDia, recente = false, hoje }: ItemDoDiaProps) {
  const minijogo = metadadosDe(prescricao.minijogo);
  const destino = caminhoDaExecucao(acompanhamento.id, prescricao.id);
  const pendente = prescricao.estado.feedbackPendente;

  const origem = (
    <span className={styles.origem}>
      <span>{acompanhamento.clinica.nome}</span>
      {forma === 'destaque' && <span className={styles.titulo}>{acompanhamento.titulo}</span>}
    </span>
  );

  /* "Último dia" é urgência, não recompensa: etiqueta neutra com relógio. O
     dourado da tela fica na semana (a chama e o anel de hoje). */
  const etiqueta = pendente ? (
    <span className={styles.etiqueta} data-tom="atencao">
      <Simbolo nome="chat" tamanho={0.95} />
      Conte como foi
    </span>
  ) : ultimoDia ? (
    <span className={styles.etiqueta} data-tom="ultimo">
      <Simbolo nome="schedule" tamanho={0.95} />
      Último dia
    </span>
  ) : null;

  if (forma === 'feito') {
    return (
      <div className={styles.feito} data-recente={recente || undefined}>
        <span className={styles.marca} aria-hidden="true">
          <Simbolo nome="check" tamanho={1} />
        </span>
        <span className={styles.texto}>
          <span className={styles.nomeLinha}>{prescricao.exercicio.nome}</span>
          {origem}
        </span>
        <span className={styles.quando}>
          {recente ? <span className={styles.agora}>Feito agora</span> : <span className="sr-only">Feito. </span>}
          {prescricao.estado.proximaLiberacao && `Libera ${quandoLibera(prescricao.estado.proximaLiberacao, hoje)}`}
        </span>
      </div>
    );
  }

  if (forma === 'destaque') {
    return (
      <article className={styles.destaque}>
        <div className={styles.cabeca}>
          <div>
            <h3 className={styles.nome}>{prescricao.exercicio.nome}</h3>
            {origem}
          </div>
          {/* Com feedback pendente a tecla já diz "Contar como foi": a etiqueta repetiria. */}
          {!pendente && etiqueta}
        </div>
        <ul className={styles.detalhes}>
          <li>
            <Simbolo nome="sports_esports" tamanho={1.05} />
            {minijogo?.nome}
          </li>
          <li>
            <Simbolo nome="repeat" tamanho={1.05} />
            {resumoDaConfig(prescricao.config)}
          </li>
          <li>
            <Simbolo nome="schedule" tamanho={1.05} />
            {duracaoAproximada(prescricao.config)}
          </li>
        </ul>
        <ButtonLink to={destino} variant="primary" inline className={styles.tecla}>
          {/* O triângulo começa um exercício; contar como foi é outra ação. */}
          {pendente ? <Simbolo nome="chat" tamanho={1.05} /> : <PlayMark size={15} aria-hidden="true" />}
          {pendente ? 'Contar como foi' : 'Fazer agora'}
        </ButtonLink>
      </article>
    );
  }

  return (
    <Link to={destino} className={styles.linha}>
      <span className={styles.texto}>
        <span className={styles.nomeLinha}>{prescricao.exercicio.nome}</span>
        {origem}
      </span>
      {etiqueta}
      <span className={styles.duracao}>{duracaoAproximada(prescricao.config)}</span>
      <Simbolo nome="chevron_right" className={styles.seta} />
    </Link>
  );
}
