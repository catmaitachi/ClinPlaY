import { Callout } from '../../../../components/ui/Callout/Callout';
import { ListaDeExecucoes } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import type { FeedbackNovo } from '../../types';
import styles from './FeedbacksNovos.module.css';

type Props = {
  feedbacks: FeedbackNovo[];
  aoVer: (ids: string[]) => void;
  enviando: boolean;
  erro: string;
};

/**
 * Os feedbacks que o profissional ainda não viu, na janela "Feedbacks de [paciente]".
 *
 * Usa a mesma `ListaDeExecucoes` da janela "Execuções" do acompanhamento (padronizadas
 * em 19/10/2026, a pedido do Lucas): a mesma linha (dia, exercício e observação, a
 * etiqueta "novo", o visto e a nota em pontos) e o mesmo "Marcar tudo como visto" em
 * cima, à direita. Um feedback novo é uma execução com nota que ainda não foi vista, e
 * por isso cabe sem adaptação. Com o modo seguro, a observação não vem do servidor.
 */
export function FeedbacksNovos({ feedbacks, aoVer, enviando, erro }: Props) {
  return (
    <div className={styles.feedbacks}>
      {erro && <Callout tom="erro">{erro}</Callout>}
      <ListaDeExecucoes
        execucoes={feedbacks.map((f) => ({ ...f, vistoPeloProfissional: false }))}
        aoVer={(id) => aoVer([id])}
        aoVerTodas={aoVer}
        enviando={enviando}
      />
    </div>
  );
}
