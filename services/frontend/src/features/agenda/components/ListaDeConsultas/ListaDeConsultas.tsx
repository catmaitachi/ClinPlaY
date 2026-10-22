import type { ReactNode } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { ConsultaMarcada } from '../CalendarioDoMes/CalendarioDoMes';
import { eixoDoDia, faltamTexto, horaDosMinutos } from '../../relogio';
import { useMinutoAtual } from '../../useMinutoAtual';
import styles from './ListaDeConsultas.module.css';

type Props = {
  consultas: ConsultaMarcada[];
  hoje: string;
  vazio: ReactNode;
  /** Tocar numa consulta abre os dados dela, com remarcar e cancelar para quem pode. */
  aoAbrir: (consulta: ConsultaMarcada) => void;
};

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
 * As consultas do dia num eixo de horas (o "Relógio do dia", 21/10/2026): a hora
 * cheia à esquerda, só na primeira consulta dela, e um fio vertical que liga o dia.
 * Hoje, a marca do agora (um traço navy)
 * fica entre a última que passou e a próxima, e anda a cada minuto; a próxima ganha
 * contorno e diz quanto falta. Desde 21/10/2026 a consulta é da agenda, não do
 * acompanhamento: tocar nela abre os dados dela (paciente, contato, tratamento) numa
 * janela, de onde se remarca ou cancela. As de outros profissionais vêm flat.
 */
export function ListaDeConsultas({ consultas, hoje, vazio, aoAbrir }: Props) {
  const temHoje = consultas.some((c) => c.quando.startsWith(hoje));
  const agora = useMinutoAtual(temHoje);
  if (consultas.length === 0) return typeof vazio === 'string' ? <p className={styles.vazio}>{vazio}</p> : vazio;
  const dias = new Map<string, ConsultaMarcada[]>();
  for (const c of consultas) {
    const dia = c.quando.slice(0, 10);
    dias.set(dia, [...(dias.get(dia) ?? []), c]);
  }

  return (
    <div className={styles.dias}>
      {[...dias.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dia, lista]) => (
        <section key={dia} className={styles.dia} aria-label={rotuloDoDia(dia, hoje)}>
          <h3 className={styles.titulo} data-hoje={dia === hoje || undefined}>
            {rotuloDoDia(dia, hoje)}
            <span className={styles.contagem}>{lista.length === 1 ? '1 consulta' : `${lista.length} consultas`}</span>
          </h3>
          <ol className={styles.eixo}>
            {eixoDoDia(lista, dia, hoje, dia === hoje ? agora : null).map((linha) => {
              if (linha.tipo === 'agora') {
                const hora = horaDosMinutos(linha.minutos);
                return (
                  <li key="agora" className={styles.agora} aria-label={`Agora, ${hora}`}>
                    <span className={styles.agoraHora} aria-hidden="true">
                      {hora}
                    </span>
                    <span className={styles.agoraTraco} aria-hidden="true" />
                  </li>
                );
              }
              const c = linha.consulta;
              const detalhe = [
                c.tratamento?.titulo ?? (c.paciente.vinculoId ? 'Sem tratamento' : 'Sem cadastro'),
                !c.minha && `com ${c.profissional.nome}`,
              ]
                .filter(Boolean)
                .join(', ');
              return (
                <li key={c.id} className={styles.linha} data-nova-hora={linha.mostraHora || undefined}>
                  <span className={styles.marcaHora} aria-hidden="true">
                    {linha.mostraHora ? `${linha.hora}h` : ''}
                  </span>
                  <span className={styles.trilho}>
                    <button
                      type="button"
                      className={styles.consulta}
                      data-estado={linha.estado}
                      data-outra={!c.minha || undefined}
                      aria-haspopup="dialog"
                      onClick={() => aoAbrir(c)}
                    >
                      <span className={styles.hora}>{c.quando.slice(11, 16)}</span>
                      <span className={styles.quem}>
                        <span className={styles.paciente}>{c.paciente.nome}</span>
                        <span className={styles.detalhe}>
                          {linha.faltam !== null && <strong className={styles.faltam}>{faltamTexto(linha.faltam)} · </strong>}
                          {detalhe}
                        </span>
                      </span>
                      {c.situacao === 'CONFIRMADA' ? (
                        <span className={styles.confirmada}>
                          <Simbolo nome="check" tamanho={1} />
                          Confirmada
                        </span>
                      ) : (
                        <Simbolo nome="chevron_right" className={styles.seta} />
                      )}
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
