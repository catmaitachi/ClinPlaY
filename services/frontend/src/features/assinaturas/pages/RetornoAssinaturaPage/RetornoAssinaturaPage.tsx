import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { mensagemDeErro } from '../../../clinicas/api';
import styles from '../../../pagamentos/pages/retorno.module.css';
import { conferirAssinatura } from '../../api';

/**
 * A volta do responsável depois da página de assinatura do Mercado Pago
 * (`/assinaturas/retorno?clinica=…`). **O que vem na URL não decide nada**: a tela só pede
 * ao servidor que confira no Mercado Pago e leva à página Plano, que mostra o resultado e
 * continua conferindo sozinha. O envio acontece UMA vez (a `ref` trava o StrictMode).
 */
export function RetornoAssinaturaPage() {
  const [parametros] = useSearchParams();
  const navigate = useNavigate();
  const clinicaId = parametros.get('clinica');
  const enviado = useRef(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!clinicaId || enviado.current) return;
    enviado.current = true;
    conferirAssinatura(clinicaId).then(
      () => navigate(`/clinicas/${clinicaId}/plano`, { replace: true }),
      (falha: unknown) => setErro(mensagemDeErro(falha)),
    );
  }, [clinicaId, navigate]);

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Plano</h1>
      {!clinicaId || erro ? (
        <>
          <Callout tom="erro">{erro || 'Não foi possível identificar a clínica. Abra a página Plano para conferir.'}</Callout>
          <div className={styles.acoes}>
            <ButtonLink variant="link" inline to={clinicaId ? `/clinicas/${clinicaId}/plano` : '/dashboard'}>
              {clinicaId ? 'Ir para Plano' : 'Ir para o início'}
            </ButtonLink>
          </div>
        </>
      ) : (
        <p className={styles.esperando} role="status">
          Conferindo a assinatura com o Mercado Pago…
        </p>
      )}
    </div>
  );
}
