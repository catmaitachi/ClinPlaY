import { DIAS_DA_SEMANA, gradeDoMes } from '../../calendario';
import type { Consulta } from '../../types';
import styles from './CalendarioDoMes.module.css';

/** A consulta e se ela é de quem lê (as de outros profissionais vêm flat). */
export type ConsultaMarcada = Consulta & { minha: boolean };

type Props = {
  ano: number;
  mes: number;
  consultas: ConsultaMarcada[];
  hoje: string;
  selecionado: string;
  aoSelecionar: (iso: string) => void;
  /** Ao escolher o dia de uma consulta: os dias antes deste ficam desligados. */
  aPartirDe?: string;
};

const DIA_POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const MAXIMO_NA_CELULA = 3;

/**
 * O mês da agenda em grade, de segunda a domingo. Cada dia mostra as primeiras
 * consultas (hora e paciente) e quantas mais há; no celular, só pontos. Tocar no
 * dia mostra a lista dele embaixo. As consultas de outros profissionais vêm
 * flat; as do próprio, verdes.
 */
export function CalendarioDoMes({ ano, mes, consultas, hoje, selecionado, aoSelecionar, aPartirDe }: Props) {
  const porDia = new Map<string, ConsultaMarcada[]>();
  for (const c of consultas) {
    const dia = c.quando.slice(0, 10);
    porDia.set(dia, [...(porDia.get(dia) ?? []), c]);
  }

  return (
    <div className={styles.calendario}>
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
                const doDia = porDia.get(d.iso) ?? [];
                const rotulo = `${DIA_POR_EXTENSO.format(new Date(`${d.iso}T12:00:00`))}, ${
                  doDia.length === 0 ? 'sem consulta' : doDia.length === 1 ? '1 consulta' : `${doDia.length} consultas`
                }`;
                return (
                  <td key={d.iso} className={styles.celula} data-fora={!d.doMes || undefined}>
                    <button
                      type="button"
                      className={styles.dia}
                      aria-pressed={d.iso === selecionado}
                      aria-current={d.iso === hoje ? 'date' : undefined}
                      aria-label={rotulo}
                      disabled={aPartirDe !== undefined && d.iso < aPartirDe}
                      onClick={() => aoSelecionar(d.iso)}
                    >
                      <span className={styles.numero}>{d.dia}</span>
                      {doDia.length > 0 && (
                        <>
                          <span className={styles.consultas} aria-hidden="true">
                            {doDia.slice(0, MAXIMO_NA_CELULA).map((c) => (
                              <span key={c.id} className={styles.consulta} data-minha={c.minha || undefined}>
                                <span className={styles.hora}>{c.quando.slice(11, 16)}</span> {c.paciente.nome.split(' ')[0]}
                              </span>
                            ))}
                            {doDia.length > MAXIMO_NA_CELULA && <span className={styles.mais}>+{doDia.length - MAXIMO_NA_CELULA}</span>}
                          </span>
                          <span className={styles.pontos} aria-hidden="true">
                            {doDia.slice(0, 4).map((c) => (
                              <span key={c.id} className={styles.ponto} data-minha={c.minha || undefined} />
                            ))}
                          </span>
                        </>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
