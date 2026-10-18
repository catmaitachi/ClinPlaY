import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { dataCurta, quandoEhAConsulta } from '../../../acompanhamentos/formato';
import type { AcompanhamentoNaClinica } from '../../types';
import styles from './LinhaDeAcompanhamento.module.css';

const SITUACAO: Record<string, string> = {
  PROPOSTO: 'Aguardando aceite',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  FINALIZADO: 'Finalizado',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

/**
 * Um acompanhamento na clínica, do lado do profissional: quem é o paciente, a
 * adesão do período, o último feedback e o que pede atenção (feedback novo,
 * consulta por marcar). A linha inteira leva ao acompanhamento.
 */
export function LinhaDeAcompanhamento({ a, hoje }: { a: AcompanhamentoNaClinica; hoje: string }) {
  const ativo = a.situacao === 'ATIVO';
  return (
    <Link to={`/acompanhamentos/${a.id}`} className={styles.linha} data-ativo={ativo || undefined}>
      <span className={styles.quem}>
        <span className={styles.paciente}>{a.paciente.nome}</span>
        <span className={styles.titulo}>{a.titulo}</span>
      </span>

      {ativo ? (
        <span className={styles.adesao}>
          <span className={styles.trilho} aria-hidden="true">
            <span className={styles.preenchimento} style={{ '--feito': (a.adesao ?? 0) / 100 } as CSSProperties} />
          </span>
          <span className={styles.numero}>{a.adesao === null ? 'sem dado' : `${a.adesao}%`}</span>
          <span className="sr-only">de adesão no período</span>
        </span>
      ) : (
        <span className={styles.situacao}>{SITUACAO[a.situacao] ?? a.situacao}</span>
      )}

      <span className={styles.sinais}>
        {a.feedbacksNaoVistos > 0 && (
          <span className={styles.sinal} data-tom="novo">
            <Simbolo nome="mark_chat_unread" tamanho={1} />
            {a.feedbacksNaoVistos === 1 ? '1 novo' : `${a.feedbacksNaoVistos} novos`}
          </span>
        )}
        {a.faltaMarcarConsulta && (
          <span className={styles.sinal} data-tom="aviso">
            <Simbolo nome="event_busy" tamanho={1} />
            Marcar consulta
          </span>
        )}
        {a.proximaConsulta && !a.faltaMarcarConsulta && (
          <span className={styles.sinal}>
            <Simbolo nome="calendar_month" tamanho={1} />
            {quandoEhAConsulta(a.proximaConsulta, hoje)}
          </span>
        )}
        {a.ultimoFeedback && ativo && (
          <span className={styles.sinal}>
            Dificuldade {a.ultimoFeedback.dificuldade} em {dataCurta(a.ultimoFeedback.dia).split(', ')[1]}
          </span>
        )}
      </span>
      <Simbolo nome="chevron_right" className={styles.seta} />
    </Link>
  );
}
