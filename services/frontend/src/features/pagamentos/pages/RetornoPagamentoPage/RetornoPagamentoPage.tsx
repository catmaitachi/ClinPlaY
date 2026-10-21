import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { conciliarPagamento } from '../../api';
import { quando } from '../../rotulos';
import type { MeuPagamento } from '../../types';
import styles from '../retorno.module.css';

/**
 * A volta do paciente depois da página de pagamento do Mercado Pago
 * (`/pagamentos/retorno?external_reference=…&status=…`), porta da página do Isaias.
 *
 * **O que vem na URL não decide nada.** `status=approved` qualquer um escreve à mão; a tela
 * só usa a referência (o id do NOSSO pagamento) para pedir ao servidor que confira no
 * Mercado Pago (PAG-A03). Confirmado, leva ao acompanhamento, que já começou. Ainda em
 * processamento, diz isso e leva ao acompanhamento, cuja tela continua conferindo sozinha.
 * Esta conferência é também o que faz o pagamento chegar em desenvolvimento, onde o aviso
 * do Mercado Pago não alcança o `localhost`.
 *
 * O envio acontece UMA vez (a `ref` trava o StrictMode, que roda cada efeito duas vezes).
 */
export function RetornoPagamentoPage() {
  const [parametros] = useSearchParams();
  const navigate = useNavigate();
  const pagamentoId = parametros.get('external_reference');
  const recusadoNaPagina = ['rejected', 'failure', 'null'].includes(parametros.get('status') ?? parametros.get('collection_status') ?? '');
  const enviado = useRef(false);
  const [resultado, setResultado] = useState<MeuPagamento | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!pagamentoId || enviado.current) return;
    enviado.current = true;
    conciliarPagamento(pagamentoId).then(
      (pagamento) => {
        if (pagamento.status === 'PAGO') navigate(`/acompanhamentos/${pagamento.acompanhamentoId}`, { replace: true });
        else setResultado(pagamento);
      },
      (falha: unknown) => setErro(mensagemDeErro(falha)),
    );
  }, [pagamentoId, navigate]);

  if (!pagamentoId || erro) {
    return (
      <div className={styles.pagina}>
        <h1 className={styles.titulo}>Pagamento</h1>
        <Callout tom="erro">{erro || 'Não foi possível identificar o pagamento. Abra o acompanhamento para conferir.'}</Callout>
        <div className={styles.acoes}>
          <ButtonLink variant="link" inline to="/dashboard">
            Ir para o início
          </ButtonLink>
        </div>
      </div>
    );
  }
  if (!resultado) {
    return (
      <div className={styles.pagina}>
        <h1 className={styles.titulo}>Pagamento</h1>
        <p className={styles.esperando} role="status">
          Conferindo o pagamento com o Mercado Pago…
        </p>
      </div>
    );
  }

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Pagamento</h1>
      {resultado.status !== 'PENDENTE' ? (
        <Callout tom="aviso">Esta cobrança não está mais esperando pagamento. Abra o acompanhamento para ver a situação dela.</Callout>
      ) : recusadoNaPagina ? (
        <Callout tom="aviso">O pagamento não foi aprovado. Você pode tentar de novo, por Pix ou outro cartão, até {quando(resultado.expiraEm)}.</Callout>
      ) : (
        <Callout tom="info">O pagamento está em processamento. Assim que o Mercado Pago confirmar, o acompanhamento começa.</Callout>
      )}
      <div className={styles.acoes}>
        <ButtonLink variant="primary" inline to={`/acompanhamentos/${resultado.acompanhamentoId}`}>
          Ver o acompanhamento
        </ButtonLink>
      </div>
    </div>
  );
}
