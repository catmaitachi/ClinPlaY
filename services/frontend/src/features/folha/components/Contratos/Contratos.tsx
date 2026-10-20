import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoContratos, caminhoRescisoes } from '../../api';
import { mensagemDaFolha } from '../../mensagens';
import type { Funcionario, Rescisao as RescisaoDto } from '../../types';
import { ListaDeContratos } from './ListaDeContratos';
import { Rescisao } from './Rescisao';
import styles from './Contratos.module.css';

type Props = {
  clinicaId: string;
  /** Quantos profissionais ainda não têm contrato: aparece na pílula, para chamar o cadastro. */
  semContrato: number;
  /** Algo mudou nos contratos: a folha do mês e o painel releem. */
  aoMudar: () => void;
  /** Abrir de fora (o aviso "Ver contratos" da folha), além da pílula. */
  aberto: boolean;
  setAberto: (aberto: boolean) => void;
};

/**
 * "Contratos", na barra da Folha: a janela com os contratos de trabalho da equipe e, dentro
 * dela, a rescisão de cada um.
 *
 * Janela, e não uma aba ou uma página da Folha: a regra do painel é que uma seção do menu
 * não ganha submenu. O que é secundário à tela (cadastrar contrato, calcular rescisão)
 * abre em janela por cima dela, como "Convidar" e "Novo acompanhamento". A rescisão é uma
 * VISTA desta mesma janela, com "Contratos" para voltar, e não uma segunda janela por
 * cima da primeira.
 */
export function Contratos({ clinicaId, semContrato, aoMudar, aberto, setAberto }: Props) {
  return (
    <>
      <Pilula icone="contract" onClick={() => setAberto(true)}>
        Contratos
        {semContrato > 0 && (
          <span className={styles.pendentes}>
            {semContrato}
            <span className="sr-only"> sem contrato</span>
          </span>
        )}
      </Pilula>
      <JanelaDeContratos clinicaId={clinicaId} aberto={aberto} aoFechar={() => setAberto(false)} aoMudar={aoMudar} />
    </>
  );
}

function JanelaDeContratos({ clinicaId, aberto, aoFechar, aoMudar }: { clinicaId: string; aberto: boolean; aoFechar: () => void; aoMudar: () => void }) {
  const [rescisaoDe, setRescisaoDe] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const contratos = useConsulta<Funcionario[]>(aberto ? caminhoContratos(clinicaId) : null, mensagemDaFolha);
  const rescisoes = useConsulta<RescisaoDto[]>(aberto ? caminhoRescisoes(clinicaId) : null, mensagemDaFolha);
  const pessoa = rescisaoDe ? contratos.dados?.find((f) => f.vinculoId === rescisaoDe) : undefined;

  const mudou = (mensagem: string) => {
    setAviso(mensagem);
    contratos.recarregar();
    rescisoes.recarregar();
    aoMudar();
  };
  const fechar = () => {
    setRescisaoDe(null);
    aoFechar();
  };

  return (
    <Dialogo aberto={aberto} titulo={pessoa ? `Rescisão de ${pessoa.nome}` : 'Contratos'} largura="largo" aoFechar={fechar}>
      <div className={styles.janela}>
        <p className="sr-only" role="status" aria-live="polite">
          {aviso}
        </p>
        {pessoa ? (
          <>
            <div>
              <Button type="button" variant="link" inline onClick={() => setRescisaoDe(null)} className={styles.voltar}>
                <Simbolo nome="chevron_left" tamanho={1.1} />
                Contratos
              </Button>
            </div>
            <Rescisao
              key={pessoa.vinculoId}
              clinicaId={clinicaId}
              funcionario={pessoa}
              registrada={rescisoes.dados?.find((r) => r.vinculoId === pessoa.vinculoId) ?? null}
              aoMudar={mudou}
            />
          </>
        ) : (
          <ListaDeContratos clinicaId={clinicaId} lista={contratos} aoMudar={mudou} abrirRescisao={setRescisaoDe} />
        )}
      </div>
    </Dialogo>
  );
}
