import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraAteAConsulta } from '../../../engajamento/components/BarraAteAConsulta/BarraAteAConsulta';
import { quandoEhAConsulta, situacaoDaBarra } from '../../formato';
import type { ResumoDoAcompanhamento } from '../../types';
import styles from './CartaoDeAcompanhamento.module.css';

type CartaoProps = { acompanhamento: ResumoDoAcompanhamento; hoje: string };

const SITUACAO = { 'em-dia': 'Em dia', quase: 'Quase em dia', atras: 'Atrás do previsto', 'sem-dado': '' } as const;

/**
 * Um acompanhamento no início do paciente: título, clínica e profissional, a
 * barra até a consulta e a data dela. O cartão inteiro leva ao acompanhamento,
 * por isso ele tem relevo e reage ao ponteiro.
 */
export function CartaoDeAcompanhamento({ acompanhamento: a, hoje }: CartaoProps) {
  const situacao = situacaoDaBarra(a.barra);
  /* A proposta ainda não tem barra nem consulta: o cartão diz que espera a resposta. */
  if (a.situacao === 'PROPOSTO' || a.situacao === 'AGUARDANDO_PAGAMENTO') {
    const pagar = a.situacao === 'AGUARDANDO_PAGAMENTO';
    return (
      <Link to={`/acompanhamentos/${a.id}`} className={styles.cartao}>
        <span className={styles.cabeca}>
          <span className={styles.titulo}>{a.titulo}</span>
          <span className={styles.situacao} data-situacao="proposta">
            {pagar ? 'Falta pagar' : 'Proposta'}
          </span>
        </span>
        <span className={styles.quem}>
          <span>
            <Simbolo nome="domain" tamanho={1.05} />
            {a.clinica.nome}
          </span>
          <span>
            <Simbolo nome="person" tamanho={1.05} />
            {a.profissional.nome}
          </span>
        </span>
        <span className={styles.consulta}>
          <Simbolo nome="chevron_right" tamanho={1.05} />
          {pagar ? 'Pague para começar' : 'Veja os exercícios e responda'}
        </span>
      </Link>
    );
  }
  return (
    <Link to={`/acompanhamentos/${a.id}`} className={styles.cartao}>
      <span className={styles.cabeca}>
        <span className={styles.titulo}>{a.titulo}</span>
        {situacao !== 'sem-dado' && (
          <span className={styles.situacao} data-situacao={situacao}>
            {SITUACAO[situacao]}
          </span>
        )}
      </span>
      <span className={styles.quem}>
        <span>
          <Simbolo nome="domain" tamanho={1.05} />
          {a.clinica.nome}
        </span>
        <span>
          <Simbolo nome="person" tamanho={1.05} />
          {a.profissional.nome}
        </span>
      </span>
      <BarraAteAConsulta barra={a.barra} />
      <span className={styles.consulta}>
        <Simbolo nome="calendar_month" tamanho={1.05} />
        {a.proximaConsulta ? `Consulta ${quandoEhAConsulta(a.proximaConsulta, hoje)}` : 'Sem consulta marcada'}
      </span>
    </Link>
  );
}
