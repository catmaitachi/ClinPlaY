import { Valor } from '../../../../components/ui/Valor/Valor';
import { MOTIVOS } from '../../constants';
import { reais } from '../../formato';
import type { Rescisao } from '../../types';
import styles from './ReciboDaRescisao.module.css';

/**
 * A conta da rescisão como o servidor a fez: cada parcela com a base que a gerou (os dias,
 * os avos) e o total grande no pé.
 *
 * É um poço (área que recebe o resultado), e não um card: ele não se clica, ele se lê.
 * Sem conta, o poço diz o que falta, em vez de mostrar zeros que pareceriam resultado.
 */
export function ReciboDaRescisao({ conta, titulo }: { conta: Rescisao | null; titulo: string }) {
  return (
    <section className={styles.recibo} aria-labelledby="titulo-do-recibo" aria-live="polite">
      <h2 id="titulo-do-recibo" className={styles.titulo}>
        {titulo}
      </h2>
      {!conta ? (
        <p className={styles.espera}>Preencha o desligamento e calcule para ver a conta.</p>
      ) : (
        <>
          <dl className={styles.parcelas}>
            <Parcela rotulo="Saldo de salário" base={`${conta.diasTrabalhados} ${conta.diasTrabalhados === 1 ? 'dia' : 'dias'}`} valor={conta.saldoSalario} />
            {conta.diasDeAviso > 0 && <Parcela rotulo="Aviso prévio indenizado" base={`${conta.diasDeAviso} dias`} valor={conta.avisoPrevio} />}
            {conta.avosDeFerias > 0 && <Parcela rotulo="Férias proporcionais + 1/3" base={`${conta.avosDeFerias}/12`} valor={conta.feriasProporcionais} />}
            {MOTIVOS[conta.motivo].multa && conta.saldoFgts != null && (
              <Parcela rotulo="Multa do FGTS" base={`sobre ${reais(conta.saldoFgts)} ${conta.saldoFgtsEstimado ? 'estimados pelo contrato' : 'do extrato'}`} valor={conta.multaRescisoria} />
            )}
          </dl>
          {conta.saldoFgtsEstimado && (
            <p className={styles.nota}>A estimativa soma os depósitos de 8% desde a admissão e fica abaixo do extrato, que tem os juros da Caixa.</p>
          )}
          <div className={styles.total}>
            <span>Total</span>
            <Valor valor={conta.total} destaque />
          </div>
        </>
      )}
    </section>
  );
}

function Parcela({ rotulo, base, valor }: { rotulo: string; base: string; valor: number }) {
  return (
    <div className={styles.parcela}>
      <dt>
        {rotulo}
        <span className={styles.base}>{base}</span>
      </dt>
      <dd>
        <Valor valor={valor} />
      </dd>
    </div>
  );
}
