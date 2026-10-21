import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { ConsultaMarcada } from '../CalendarioDoMes/CalendarioDoMes';
import styles from './ListaDeConsultas.module.css';

type Props = { consultas: ConsultaMarcada[]; clinicaId: string; hoje: string; vazio: ReactNode };

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function rotuloDoDia(dia: string, hoje: string) {
  const amanha = new Date(`${hoje}T12:00:00`);
  amanha.setDate(amanha.getDate() + 1);
  const amanhaISO = `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(amanha.getDate()).padStart(2, '0')}`;
  const extenso = DIA.format(new Date(`${dia}T12:00:00`));
  if (dia === hoje) return `Hoje, ${extenso}`;
  if (dia === amanhaISO) return `Amanhã, ${extenso}`;
  return extenso.charAt(0).toUpperCase() + extenso.slice(1);
}

/**
 * Consultas por dia, com o dia como cabeçalho e um fio entre os dias. As do
 * próprio profissional levam ao acompanhamento; as de outros não, porque a permissão
 * de agenda não abre o acompanhamento de outro profissional.
 */
export function ListaDeConsultas({ consultas, clinicaId, hoje, vazio }: Props) {
  if (consultas.length === 0) return typeof vazio === 'string' ? <p className={styles.vazio}>{vazio}</p> : vazio;
  const dias = new Map<string, ConsultaMarcada[]>();
  for (const c of [...consultas].sort((x, y) => x.quando.localeCompare(y.quando))) {
    const dia = c.quando.slice(0, 10);
    dias.set(dia, [...(dias.get(dia) ?? []), c]);
  }

  return (
    <div className={styles.dias}>
      {[...dias.entries()].map(([dia, lista]) => (
        <section key={dia} className={styles.dia} aria-label={rotuloDoDia(dia, hoje)}>
          <h3 className={styles.titulo} data-hoje={dia === hoje || undefined}>
            {rotuloDoDia(dia, hoje)}
            <span className={styles.contagem}>{lista.length === 1 ? '1 consulta' : `${lista.length} consultas`}</span>
          </h3>
          <ul className={styles.lista}>
            {lista.map((c) => {
              const conteudo = (
                <>
                  <span className={styles.hora}>{c.quando.slice(11, 16)}</span>
                  <span className={styles.quem}>
                    {c.paciente}
                    {!c.minha && <span className={styles.detalhe}>com {c.profissional}</span>}
                  </span>
                  {c.minha && <Simbolo nome="chevron_right" className={styles.seta} />}
                </>
              );
              return (
                <li key={c.id}>
                  {c.minha ? (
                    <Link to={`/clinicas/${clinicaId}/tratamentos/${c.acompanhamentoId}`} className={styles.consulta}>
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={styles.consulta} data-outra>
                      {conteudo}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
