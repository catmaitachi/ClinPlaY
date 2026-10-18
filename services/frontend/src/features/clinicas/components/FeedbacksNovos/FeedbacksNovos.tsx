import { Callout } from '../../../../components/ui/Callout/Callout';
import { ListaDeExecucoes } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import type { FeedbackNovo } from '../../types';

type Props = { feedbacks: FeedbackNovo[]; aoVer: (id: string) => void; erro: string };

/**
 * Os feedbacks que o profissional ainda não leu, abertos dentro da linha do
 * paciente, no mesmo molde das execuções do detalhe do tratamento: o dia, o
 * exercício e a observação, a nota em pontos e o botão de visto de cada um.
 * "Marcar todos" fica na linha, ao lado do botão que abriu. Com o modo seguro, a
 * observação não vem do servidor e a linha diz só a dificuldade.
 */
export function FeedbacksNovos({ feedbacks, aoVer, erro }: Props) {
  return (
    <div>
      <ListaDeExecucoes execucoes={feedbacks.map((f) => ({ ...f, vistoPeloProfissional: false }))} aoVer={aoVer} semMarcaDeNovo />
      {erro && <Callout tom="erro">{erro}</Callout>}
    </div>
  );
}
