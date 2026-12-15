import { situacaoDaAdesao } from '../../../acompanhamentos/formato';
import type { AcompanhamentoNaClinica } from '../../types';
import styles from './AdesaoCurta.module.css';

const SITUACAO = { 'em-dia': 'Em dia', quase: 'Quase em dia', atras: 'Atrasado' } as const;

/**
 * A adesão dos últimos 7 dias numa linha, para o profissional (ENG-L1): o número e a
 * situação ao lado, com a cor dela. A barra é só da paciente (pedido do Lucas,
 * 21/10/2026). Lê-se, não se toca: é flat. Sem execução prevista, a tela diz que não
 * há dado.
 */
export function AdesaoCurta({ a }: { a: AcompanhamentoNaClinica }) {
  const s = situacaoDaAdesao(a.adesao);
  if (s === 'sem-dado' || !a.adesao) return <span className={styles.semDado}>Sem dado</span>;
  return (
    <span className={styles.adesao} data-situacao={s}>
      <span className={styles.numero}>{a.adesao.percentual}%</span>
      <span className={styles.situacao} data-situacao={s}>
        {SITUACAO[s]}
      </span>
    </span>
  );
}
