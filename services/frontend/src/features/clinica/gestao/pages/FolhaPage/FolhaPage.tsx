import { Link, useSearchParams } from 'react-router-dom';
import { ButtonLink } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { useClinicaAtual } from '../../../hooks/useClinica';
import { SecaoContratos } from '../../components/SecaoContratos/SecaoContratos';
import { SecaoFolha } from '../../components/SecaoFolha/SecaoFolha';
import { useFolha } from '../../hooks/useGestao';
import styles from '../../gestao.module.css';

/**
 * A folha de pagamento da clínica: contratos em cima, a folha do mês embaixo, e em cada
 * contracheque os lançamentos (benefícios e adicionais do RF24, descontos do RF25).
 *
 * A guarda de permissão é de TELA e é conveniência, como a do `/admin`: quem protege os
 * dados é o servidor, que confere `adminFolha` a cada requisição. Ela fica num componente
 * à parte para os hooks da folha só existirem para quem pode usá-la, em vez de disparar
 * leituras que voltariam 403.
 */
export function FolhaPage() {
  const { minha, pode } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;

  if (!pode('adminFolha')) {
    return <div className={styles.pilha}>
      <Callout tom="aviso" role="alert">A folha de pagamento é de quem tem a permissão de folha nesta clínica.</Callout>
      <ButtonLink inline variant="secondary" to={`${base}/gestao`}>Voltar à gestão</ButtonLink>
    </div>;
  }
  return <ConteudoFolha clinicaId={minha.clinica.id} base={base} />;
}

/** `?folha=` vem do "Voltar à folha de pagamento" do cálculo: abre na competência de lá. */
function ConteudoFolha({ clinicaId, base }: { clinicaId: string; base: string }) {
  const [parametros] = useSearchParams();
  const folha = useFolha(clinicaId, parametros.get('folha'));
  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Folha de pagamento</h2>
          <p className={styles.trilha}><Link to={`${base}/gestao`}>Gestão</Link></p>
        </div>
      </header>
      <SecaoContratos clinicaId={clinicaId} aoMudar={folha.recarregarDetalhe} />
      <SecaoFolha clinicaId={clinicaId} folha={folha} />
    </div>
  );
}
