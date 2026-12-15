import { DIAS_DA_SEMANA, gradeDoMes } from '../../calendario';
import { diaPorExtenso } from '../../quando';
import styles from './CalendarioDeLivres.module.css';

type Props = {
  ano: number;
  /** O mês de 0 a 11, como no `Date`. */
  mes: number;
  hoje: string;
  /** Quantos horários livres cada dia tem (`AAAA-MM-DD`); dia fora do mapa não tem nenhum. */
  livres: ReadonlyMap<string, number>;
  selecionado: string;
  aoSelecionar: (iso: string) => void;
};

/**
 * O mês em que o paciente escolhe o dia da consulta (RF30). Usa a mesma grade de
 * segunda a domingo do `CalendarioDoMes` do profissional, mas a pergunta é outra:
 * lá, o que está OCUPADO; aqui, onde ainda HÁ lugar. Por isso é peça à parte, e não uma
 * variante daquela: só acende o dia com horário livre, os outros ficam desligados, e
 * cada dia diz ao leitor de tela quantos horários tem.
 *
 * O dia fora do mês fica desligado mesmo com horário: escolher um dia do mês vizinho sem
 * a grade dele à vista confunde, e a seta do mês está logo acima.
 */
export function CalendarioDeLivres({ ano, mes, hoje, livres, selecionado, aoSelecionar }: Props) {
  return (
    <table className={styles.grade}>
      <thead>
        <tr>
          {DIAS_DA_SEMANA.map((d) => (
            <th key={d} scope="col" className={styles.semana}>
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {gradeDoMes(ano, mes).map((semana) => (
          <tr key={semana[0].iso}>
            {semana.map((d) => {
              const quantos = d.doMes ? (livres.get(d.iso) ?? 0) : 0;
              const rotulo = `${diaPorExtenso(d.iso)}, ${
                quantos === 0 ? 'sem horário livre' : quantos === 1 ? '1 horário livre' : `${quantos} horários livres`
              }`;
              return (
                <td key={d.iso} className={styles.celula} data-fora={!d.doMes || undefined}>
                  <button
                    type="button"
                    className={styles.dia}
                    aria-pressed={d.iso === selecionado}
                    aria-current={d.iso === hoje ? 'date' : undefined}
                    aria-label={rotulo}
                    disabled={quantos === 0}
                    onClick={() => aoSelecionar(d.iso)}
                  >
                    <span className={styles.numero}>{d.dia}</span>
                    {quantos > 0 && <span className={styles.ponto} aria-hidden="true" />}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
