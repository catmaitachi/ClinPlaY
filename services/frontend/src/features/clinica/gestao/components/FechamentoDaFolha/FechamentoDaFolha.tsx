import { useState } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { nomeDaCompetencia } from '../../formato';
import type { FolhaAtual } from '../../hooks/useGestao';
import styles from '../../gestao.module.css';

type FechamentoDaFolhaProps = {
  folha: FolhaAtual;
  /** A competência da folha na tela (`2026-10`). */
  competencia: string;
};

/**
 * Fechar a folha do mês (RF28), ou dizer que ela já fechou.
 *
 * Pede confirmação no lugar, como a exclusão de contrato: é o único gesto da folha que não
 * volta atrás, e a frase da confirmação diz o que trava. A confirmação guarda a COMPETÊNCIA
 * em que foi pedida, então trocar de mês no seletor a descarta sem efeito nenhum.
 *
 * Folha sem contracheque não oferece o botão: o servidor recusaria (`FOLHA_VAZIA`).
 */
export function FechamentoDaFolha({ folha, competencia }: FechamentoDaFolhaProps) {
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const { fechamento } = folha;
  const nome = nomeDaCompetencia(competencia);

  async function fechar() {
    if (await folha.fechar()) setConfirmando(null);
  }

  if (folha.fechada) {
    return <>
      {fechamento.sucesso
        ? <Callout tom="sucesso" role="status">{fechamento.sucesso}</Callout>
        : <Callout tom="info">Esta folha foi fechada: os lançamentos estão travados, e o contracheque em PDF de cada um é o comprovante do mês.</Callout>}
    </>;
  }
  if (folha.contracheques.length === 0) return null;

  return <>
    {fechamento.erro && <Callout tom="erro" role="alert">{fechamento.erro}</Callout>}
    {confirmando === competencia ? (
      <div className={styles.confirmacao} role="group" aria-label={`Confirmar o fechamento da folha de ${nome}`}>
        <p>
          Fechar a folha de <strong>{nome}</strong>? Nenhum lançamento entra, muda ou sai depois disso, e o salário
          de cada contrato fica gravado como está hoje. Não há como reabrir.
        </p>
        <div className={styles.acoes}>
          <Button inline variant="secondary" disabled={fechamento.enviando} onClick={() => void fechar()}>Confirmar fechamento</Button>
          <Button inline variant="ghost" disabled={fechamento.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button>
        </div>
      </div>
    ) : (
      <div className={styles.secaoCabecalho}>
        <p className={styles.nota}>Depois de pagar o mês, feche a folha: o salário de cada um fica gravado e os lançamentos travam.</p>
        <Button inline variant="secondary" onClick={() => { fechamento.limpar(); setConfirmando(competencia); }}>
          <Simbolo nome="lock" /> Fechar a folha
        </Button>
      </div>
    )}
  </>;
}
