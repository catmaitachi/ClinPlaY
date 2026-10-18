import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { duracaoAproximada, resumoDaConfig } from '../../formato';
import { caminhoDaExecucao } from '../../rotas';
import type { PrescricaoDto, ResumoDoAcompanhamento } from '../../types';
import styles from './ItemDoDia.module.css';

type ItemDoDiaProps = {
  prescricao: PrescricaoDto;
  acompanhamento: ResumoDoAcompanhamento;
  /** O exercício da vez: placa grande com a tecla 3D. Os demais são linhas. */
  destaque: boolean;
  /** O prazo acaba hoje. */
  ultimoDia: boolean;
};

/**
 * Um exercício liberado hoje. O da vez é uma placa com a tecla 3D "Fazer agora";
 * os outros são linhas inteiras clicáveis (o relevo e o hover só existem porque
 * levam a algum lugar). O último dia do prazo ganha a etiqueta dourada, que é o
 * acento da tela.
 */
export function ItemDoDia({ prescricao, acompanhamento, destaque, ultimoDia }: ItemDoDiaProps) {
  const minijogo = metadadosDe(prescricao.minijogo);
  const destino = caminhoDaExecucao(acompanhamento.id, prescricao.id);
  const pendente = prescricao.estado.feedbackPendente;

  const detalhes = (
    <ul className={styles.detalhes}>
      <li>
        <Simbolo nome="sports_esports" tamanho={1.05} />
        {minijogo?.nome}
      </li>
      <li>{resumoDaConfig(prescricao.config)}</li>
      <li>
        <Simbolo nome="schedule" tamanho={1.05} />
        {duracaoAproximada(prescricao.config)}
      </li>
    </ul>
  );

  const etiqueta = pendente ? (
    <span className={styles.etiqueta} data-tom="atencao">
      <Simbolo nome="chat" tamanho={0.95} />
      Conte como foi
    </span>
  ) : ultimoDia ? (
    <span className={styles.etiqueta} data-tom="ultimo">
      Último dia
    </span>
  ) : null;

  if (destaque) {
    return (
      <article className={styles.destaque}>
        <div className={styles.cabeca}>
          <div>
            <h3 className={styles.nome}>{prescricao.exercicio.nome}</h3>
            <p className={styles.origem}>
              {acompanhamento.clinica.nome}
              <span aria-hidden="true" className={styles.ponto} />
              {acompanhamento.titulo}
            </p>
          </div>
          {etiqueta}
        </div>
        {detalhes}
        <ButtonLink to={destino} variant="primary" inline className={styles.tecla}>
          <PlayMark size={15} aria-hidden="true" />
          {pendente ? 'Contar como foi' : 'Fazer agora'}
        </ButtonLink>
      </article>
    );
  }

  return (
    <Link to={destino} className={styles.linha}>
      <span className={styles.texto}>
        <span className={styles.nomeLinha}>{prescricao.exercicio.nome}</span>
        <span className={styles.origem}>{acompanhamento.clinica.nome}</span>
      </span>
      {etiqueta}
      <span className={styles.duracao}>{duracaoAproximada(prescricao.config)}</span>
      <Simbolo nome="chevron_right" className={styles.seta} />
    </Link>
  );
}
