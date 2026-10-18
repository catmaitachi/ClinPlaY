import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { EstadoDoDiaDto, StreakDto } from '../../../acompanhamentos/types';
import styles from './SemanaViva.module.css';

const INICIAL_DO_DIA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOME_DO_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ROTULO: Record<EstadoDoDiaDto, string> = {
  fez: 'fez',
  neutro: 'sem exercício previsto',
  perdeu: 'perdeu um prazo',
  pendente: 'hoje, ainda por fazer',
};

function diaDaSemana(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

type SemanaVivaProps = {
  streak: StreakDto;
  /** O dia de hoje acabou de virar "fez": o disco dele assenta com um gesto curto. */
  acabouDeFazer?: boolean;
};

/**
 * A streak como uma semana que se vê (contrato de direção do início do
 * paciente, "Semana viva"): cada um dos últimos 7 dias num disco, fez, folga,
 * perdeu ou hoje. A folga não quebra a sequência, e é isso que a faz dinâmica
 * (spec/modulos/engajamento.md, "Streak").
 */
export function SemanaViva({ streak, acabouDeFazer = false }: SemanaVivaProps) {
  const dias = streak.atual === 1 ? 'dia seguido' : 'dias seguidos';
  return (
    <section className={styles.semana} aria-labelledby="semana-titulo">
      <div className={styles.topo}>
        <Simbolo nome="local_fire_department" cheio className={styles.chama} tamanho={2} />
        <h2 id="semana-titulo" className={styles.titulo}>
          <span className={styles.numero}>{streak.atual}</span> {dias}
        </h2>
        <p className={styles.recorde}>Recorde: {streak.recorde}</p>
      </div>

      <ol className={styles.dias}>
        {streak.dias.map((d, i) => {
          const semana = diaDaSemana(d.dia);
          const ehHoje = i === streak.dias.length - 1;
          return (
            <li
              key={d.dia}
              className={styles.dia}
              data-estado={d.estado}
              data-hoje={ehHoje || undefined}
              data-acabou={(ehHoje && acabouDeFazer) || undefined}
            >
              <span className="sr-only">
                {ehHoje ? 'Hoje' : NOME_DO_DIA[semana]}: {ROTULO[d.estado]}
              </span>
              <span className={styles.disco} aria-hidden="true">
                {d.estado === 'fez' && <Simbolo nome="check" tamanho={1.15} />}
              </span>
              <span className={styles.inicial} aria-hidden="true">
                {ehHoje ? 'Hoje' : INICIAL_DO_DIA[semana]}
              </span>
            </li>
          );
        })}
      </ol>

      <ul className={styles.legenda} aria-hidden="true">
        <li data-estado="fez">fez</li>
        <li data-estado="neutro">folga</li>
        <li data-estado="perdeu">perdeu</li>
      </ul>
    </section>
  );
}
