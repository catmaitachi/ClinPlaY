import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { useClinicaAtual } from '../../../hooks/useClinica';
import { caminhoContratos, caminhoRescisoes } from '../../api';
import { CartaoRescisao } from '../../components/CartaoRescisao/CartaoRescisao';
import { useGestaoConsulta } from '../../hooks/useGestao';
import type { Funcionario, Rescisao } from '../../types';
import styles from '../../gestao.module.css';

/**
 * As rescisões contratuais (RF27): quem tem contrato, e a rescisão de quem foi desligado.
 *
 * A guarda de permissão é de tela, como a da folha: quem protege os dados é o servidor.
 */
export function RescisoesPage() {
  const { minha, pode } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;

  if (!pode('adminFolha')) {
    return <div className={styles.pilha}>
      <Callout tom="aviso" role="alert">As rescisões são de quem tem a permissão de folha nesta clínica.</Callout>
      <ButtonLink inline variant="secondary" to={`${base}/gestao`}>Voltar à gestão</ButtonLink>
    </div>;
  }
  return <ConteudoRescisoes clinicaId={minha.clinica.id} base={base} />;
}

function ConteudoRescisoes({ clinicaId, base }: { clinicaId: string; base: string }) {
  const contratos = useGestaoConsulta<Funcionario[]>(caminhoContratos(clinicaId));
  const rescisoes = useGestaoConsulta<Rescisao[]>(caminhoRescisoes(clinicaId));
  const [aberto, setAberto] = useState<string | null>(null);
  const comContrato = contratos.dados?.filter((f) => f.contrato) ?? [];
  const porVinculo = new Map((rescisoes.dados ?? []).map((r) => [r.vinculoId, r]));
  const erro = contratos.erro || rescisoes.erro;

  function recarregar() {
    contratos.recarregar();
    rescisoes.recarregar();
  }

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Rescisões</h2>
          <p className={styles.trilha}><Link to={`${base}/gestao`}>Gestão</Link></p>
        </div>
      </header>
      <p className={styles.nota}>
        Você informa a data, o motivo e o aviso; saldo de salário, aviso prévio, férias proporcionais e a multa do FGTS
        saem do contrato. Calcule antes de registrar: registrar encerra o contrato e tira a pessoa da folha a partir do
        mês do desligamento.
      </p>

      {erro && <Callout tom="erro" role="alert">{erro} <Button inline variant="ghost" onClick={recarregar}>Tentar novamente</Button></Callout>}
      {(contratos.carregando || rescisoes.carregando) && <p role="status">Carregando rescisões…</p>}
      {contratos.dados && rescisoes.dados && (comContrato.length === 0 ? (
        <p className={styles.vazio}>Ninguém tem contrato de trabalho ainda. <Link to={`${base}/gestao/folha`}>Cadastre os contratos na folha</Link>.</p>
      ) : (
        <ul className={styles.contracheques}>
          {comContrato.map((f) => (
            <CartaoRescisao key={f.vinculoId} clinicaId={clinicaId} funcionario={f} rescisao={porVinculo.get(f.vinculoId) ?? null}
              aberto={aberto === f.vinculoId} onAbrir={() => setAberto(f.vinculoId)} onFechar={() => setAberto(null)}
              aoMudar={recarregar} />
          ))}
        </ul>
      ))}
    </div>
  );
}
