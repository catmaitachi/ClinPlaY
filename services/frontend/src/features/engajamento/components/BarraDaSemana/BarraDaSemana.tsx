import type { CSSProperties } from 'react';
import { situacaoDaAdesao } from '../../../acompanhamentos/formato';
import type { AdesaoRecente } from '../../../acompanhamentos/types';
import styles from './BarraDaSemana.module.css';

type Props = {
  adesao: AdesaoRecente | null;
  /** `normal` no cartão do início da paciente; `grande` na tela do acompanhamento dela. */
  tamanho?: 'normal' | 'grande';
};

const exercicios = (n: number) => (n === 1 ? '1 exercício' : `${n} exercícios`);

/**
 * A adesão dos últimos 7 dias desenhada (ENG-L1; pedido do Lucas, 21/10/2026, depois
 * que a barra até a consulta saiu): um poço com o preenchimento do que foi feito. Não
 * há marca de "esperado hoje": a janela são os 7 dias completos antes de hoje, então o
 * esperado é sempre a barra cheia. Abaixo de 60% (atrás do previsto) o preenchimento
 * troca o verde pelo tom de aviso, e o texto diz o mesmo, para a cor não falar sozinha.
 * Sem execução prevista na janela, a barra não aparece: a tela diz que não há dado.
 *
 * É só da paciente (pedido do Lucas, 21/10/2026): o profissional lê o andamento no
 * gráfico de adesão por semana e, nas listas, no número com a etiqueta (`AdesaoCurta`).
 */
export function BarraDaSemana({ adesao, tamanho = 'normal' }: Props) {
  const situacao = situacaoDaAdesao(adesao);
  if (!adesao || adesao.percentual === null || situacao === 'sem-dado') {
    return <p className={styles.semDado}>Nada previsto nos últimos 7 dias.</p>;
  }
  const texto = `${adesao.percentual}%: ${adesao.feitas} de ${exercicios(adesao.previstas)} feitos nos últimos 7 dias${situacao === 'atras' ? ', atrás do previsto' : ''}`;
  return (
    <div className={styles.barra} data-tamanho={tamanho} data-situacao={situacao}>
      <div
        className={styles.trilho}
        style={{ '--feito': Math.min(100, adesao.percentual) / 100 } as CSSProperties}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={adesao.percentual}
        aria-valuetext={texto}
        aria-label="Adesão dos últimos 7 dias"
      >
        <span className={styles.preenchimento} />
      </div>
      <p className={styles.legenda}>
        <span className={styles.percentual}>{adesao.percentual}%</span>
        <span className={styles.feitas}>
          {adesao.feitas} de {adesao.previstas} nos últimos 7 dias
        </span>
      </p>
    </div>
  );
}
