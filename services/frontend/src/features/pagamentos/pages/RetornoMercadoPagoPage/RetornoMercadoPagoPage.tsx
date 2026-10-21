import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { concluirConexao } from '../../api';
import styles from '../retorno.module.css';

/**
 * A volta do Mercado Pago depois de o responsável autorizar o ClinPlaY na conta da
 * clínica (`/mercadopago/retorno?code=…&state=…`), porta da página do Isaias.
 *
 * O endereço cadastrado no Mercado Pago é FIXO e não diz de qual clínica é a conexão: quem
 * diz é o `state`, assinado pelo servidor, que também confere se quem conclui é quem
 * começou. Esta tela só entrega os dois e leva a pessoa de volta aos Recebimentos.
 *
 * **O envio acontece UMA vez, e a `ref` é o que garante.** O código do Mercado Pago é de
 * uso único, e o StrictMode roda cada efeito duas vezes em desenvolvimento: sem a trava, o
 * segundo envio voltaria "autorização inválida" com a conta já conectada.
 */
export function RetornoMercadoPagoPage() {
  const [parametros] = useSearchParams();
  const navigate = useNavigate();
  const codigo = parametros.get('code');
  const estado = parametros.get('state');
  const recusado = parametros.has('error');
  const enviado = useRef(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!codigo || !estado || enviado.current) return;
    enviado.current = true;
    concluirConexao(codigo, estado).then(
      ({ clinicaId }) =>
        navigate(`/clinicas/${clinicaId}/recebimentos`, {
          replace: true,
          state: { aviso: 'Conta do Mercado Pago conectada. Os acompanhamentos com preço já podem ser cobrados.' },
        }),
      (falha: unknown) => setErro(mensagemDeErro(falha)),
    );
  }, [codigo, estado, navigate]);

  const problema = recusado
    ? 'A autorização não foi concedida no Mercado Pago, e a conta não foi conectada.'
    : !codigo || !estado
      ? 'O Mercado Pago não devolveu a autorização. Comece a conexão de novo em Recebimentos.'
      : erro;

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Conexão com o Mercado Pago</h1>
      {problema ? (
        <>
          <Callout tom="erro">{problema}</Callout>
          <div className={styles.acoes}>
            <ButtonLink variant="link" inline to="/dashboard">
              Ir para o início
            </ButtonLink>
          </div>
        </>
      ) : (
        <p className={styles.esperando} role="status">
          Concluindo a conexão…
        </p>
      )}
    </div>
  );
}
