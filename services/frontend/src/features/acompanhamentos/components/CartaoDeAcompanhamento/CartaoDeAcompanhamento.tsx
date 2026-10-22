import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraDaSemana } from '../../../engajamento/components/BarraDaSemana/BarraDaSemana';
import { quandoEhAConsulta, situacaoDaAdesao } from '../../formato';
import type { ResumoDoAcompanhamento } from '../../types';
import styles from './CartaoDeAcompanhamento.module.css';

type CartaoProps = { acompanhamento: ResumoDoAcompanhamento; hoje: string };

const SITUACAO = { 'em-dia': 'Em dia', quase: 'Quase em dia', atras: 'Atrás do previsto', 'sem-dado': '' } as const;

/**
 * Um acompanhamento no início do paciente: título, clínica e profissional, a barra
 * dos últimos 7 dias (ENG-L1; no lugar da barra até a consulta desde 21/10/2026) e a
 * data da próxima consulta. O cartão inteiro leva ao acompanhamento,
 * por isso ele tem relevo e reage ao ponteiro.
 */
export function CartaoDeAcompanhamento({ acompanhamento: a, hoje }: CartaoProps) {
  const situacao = situacaoDaAdesao(a.adesao);
  /* O que espera o pagamento ainda não tem adesão: o cartão diz o que falta (ACO-L1). */
  if (a.situacao === 'AGUARDANDO_PAGAMENTO') {
    return (
      <Link to={`/acompanhamentos/${a.id}`} className={styles.cartao}>
        <span className={styles.cabeca}>
          <span className={styles.titulo}>{a.titulo}</span>
          <span className={styles.situacao} data-situacao="proposta">
            Falta pagar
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
          Pague para começar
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
      <BarraDaSemana adesao={a.adesao} />
      <span className={styles.consulta}>
        <Simbolo nome="calendar_month" tamanho={1.05} />
        {a.proximaConsulta ? `Consulta ${quandoEhAConsulta(a.proximaConsulta, hoje)}` : 'Sem consulta marcada'}
      </span>
    </Link>
  );
}
