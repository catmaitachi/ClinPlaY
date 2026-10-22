import { useState, type ReactNode } from 'react';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { useClinicaAbertaSeHouver } from '../../../clinicas/contexto';
import type { Consulta } from '../../types';
import { CalendarioDoMes, type ConsultaMarcada } from '../CalendarioDoMes/CalendarioDoMes';
import styles from './EscolhaNaAgenda.module.css';

type Props = {
  /** O dia escolhido (AAAA-MM-DD), ou vazio. */
  data: string;
  aoEscolher: (iso: string) => void;
  hoje: string;
  /** O erro do servidor sobre o dia, embaixo do dia escolhido. */
  erro?: string;
  /** Ao trocar: o instante da consulta que está sendo trocada, para a lista do dia dizer "esta consulta". */
  atual?: string | null;
  /**
   * O que já está marcado, para a lateral mostrar o dia. Sem isto, a agenda de quem lê,
   * do painel; quem marca para outro profissional passa a agenda dele.
   */
  consultas?: Consulta[];
  /** O resto do formulário, na lateral, depois das consultas do dia: o horário. */
  children: ReactNode;
};

const DIA_POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * O dia da consulta escolhido NA AGENDA (pedido do Lucas, 20/10/2026), ao marcar a
 * primeira vez e ao trocar: o mês do profissional, o mesmo `CalendarioDoMes` da aba
 * Agenda, com os dias passados desligados; tocado um dia, a lateral diz qual é, o
 * que já está marcado nele e pede o horário. Assim ninguém marca às cegas por cima
 * de outra consulta (a regra continua do servidor). Fora do painel, sem a agenda
 * à mão, o calendário vem vazio e a escolha funciona igual.
 */
export function EscolhaNaAgenda({ data, aoEscolher, hoje, erro, atual, consultas: dadas, children }: Props) {
  const aberta = useClinicaAbertaSeHouver();
  const consultas: ConsultaMarcada[] = (dadas ?? aberta?.painel?.minhaAgenda ?? []).map((c) => ({ ...c, minha: true }));
  const inicio = data || hoje;
  const [mes, setMes] = useState({ ano: Number(inicio.slice(0, 4)), mes: Number(inicio.slice(5, 7)) - 1 });
  const doDia = data ? consultas.filter((c) => c.quando.startsWith(data)).sort((x, y) => x.quando.localeCompare(y.quando)) : [];

  const andar = (passo: -1 | 1) =>
    setMes(({ ano, mes: m }) => {
      const d = new Date(ano, m + passo, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });

  return (
    <div className={styles.escolha}>
      <div className={styles.grade}>
        <div className={styles.agenda}>
          <SeletorDeMes
            ano={mes.ano}
            mes={mes.mes}
            aoMudar={andar}
            aoHoje={() => {
              setMes({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 });
              aoEscolher(hoje);
            }}
          />
          <CalendarioDoMes ano={mes.ano} mes={mes.mes} consultas={consultas} hoje={hoje} selecionado={data} aoSelecionar={aoEscolher} aPartirDe={hoje} />
        </div>

        <div className={styles.lateral}>
          <div className={styles.dia}>
            <span className={styles.rotulo}>Dia</span>
            <p className={styles.diaEscolhido} aria-live="polite">
              {data ? DIA_POR_EXTENSO.format(new Date(`${data}T12:00:00`)) : 'Escolha um dia na agenda'}
            </p>
            {erro && <p className={styles.erro}>{erro}</p>}
          </div>

          {data && (
            <div className={styles.dia}>
              <span className={styles.rotulo}>Já marcado neste dia</span>
              {doDia.length === 0 ? (
                <p className={styles.livre}>Nada. O dia está livre.</p>
              ) : (
                <ul className={styles.marcadas}>
                  {doDia.map((c) => (
                    <li key={c.id}>
                      <span className={styles.hora}>{c.quando.slice(11, 16)}</span>
                      {c.paciente.nome}
                      {atual && c.quando.slice(0, 16) === atual.slice(0, 16) && <span className={styles.esta}>esta consulta</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
