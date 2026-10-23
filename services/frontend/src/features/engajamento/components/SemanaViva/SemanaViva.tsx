import type { CSSProperties } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { EstadoDoDiaDto, StreakDto } from '../../../acompanhamentos/types';
import styles from './SemanaViva.module.css';

/* Três letras: com uma só, a semana tinha três S e dois Q. */
const INICIAL_DO_DIA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const NOME_DO_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ROTULO: Record<EstadoDoDiaDto, string> = {
  fez: 'carimbado',
  neutro: 'folga, sem perder prazo',
  perdeu: 'perdeu um prazo',
  pendente: 'ainda por fazer',
};

const LEGENDA: Array<{ estado: EstadoDoDiaDto; rotulo: string }> = [
  { estado: 'fez', rotulo: 'fez' },
  { estado: 'neutro', rotulo: 'folga' },
  { estado: 'perdeu', rotulo: 'perdeu' },
];

/* Carimbo de verdade nunca sai reto. O giro é fixo por dia da semana: a mesma
   casa sai sempre do mesmo jeito, e nada pula entre uma visita e outra. */
const GIRO = [-7, 5, -3, 8, -5, 3, -9];

function diaDaSemana(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

type SemanaVivaProps = {
  streak: StreakDto;
  /** Um exercício de hoje acabou de terminar: o carimbo cai na casa de hoje. */
  acabouDeFazer?: boolean;
};

/**
 * A streak como uma cartela de carimbos (contrato "Cartela de carimbos", em
 * `.impeccable/surfaces/`, 22/10/2026): o cartão de fidelidade da padaria, com uma
 * casa por dia dos últimos sete. Fez é carimbo verde; folga, casa vazia; perdeu,
 * casa tracejada; hoje leva o anel dourado. A folga não quebra a sequência
 * (spec/modulos/engajamento.md, "Streak").
 */
export function SemanaViva({ streak, acabouDeFazer = false }: SemanaVivaProps) {
  const dias = streak.atual === 1 ? 'dia seguido' : 'dias seguidos';
  return (
    <section className={styles.cartela} aria-labelledby="semana-titulo">
      <div className={styles.topo}>
        <Simbolo nome="local_fire_department" cheio className={styles.chama} tamanho={2.25} />
        <h2 id="semana-titulo" className={styles.titulo}>
          <span className={styles.numero}>{streak.atual}</span> {dias}
        </h2>
        <p className={styles.recorde}>
          Recorde <strong>{streak.recorde}</strong>
        </p>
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
              data-acabou={(ehHoje && acabouDeFazer && d.estado === 'fez') || undefined}
              style={{ '--giro': `${GIRO[semana]}deg` } as CSSProperties}
            >
              <span className="sr-only">
                {ehHoje ? 'Hoje' : NOME_DO_DIA[semana]}: {ROTULO[d.estado]}
              </span>
              <span className={styles.casa} aria-hidden="true">
                {d.estado === 'fez' && <Simbolo nome="check" tamanho={1.35} />}
              </span>
              <span className={styles.inicial} aria-hidden="true">
                {ehHoje ? 'Hoje' : INICIAL_DO_DIA[semana]}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Só os estados que aparecem na semana: legenda de estado ausente é texto à toa. */}
      <ul className={styles.legenda} aria-hidden="true">
        {LEGENDA.filter((item) => streak.dias.some((d) => d.estado === item.estado)).map((item) => (
          <li key={item.estado} data-estado={item.estado}>
            {item.rotulo}
          </li>
        ))}
      </ul>
    </section>
  );
}
