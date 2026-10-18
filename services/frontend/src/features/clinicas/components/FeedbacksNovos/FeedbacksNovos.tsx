import { Callout } from '../../../../components/ui/Callout/Callout';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Dificuldade } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import { dataCurta } from '../../../acompanhamentos/formato';
import type { FeedbackNovo } from '../../types';
import styles from './FeedbacksNovos.module.css';

type Props = {
  feedbacks: FeedbackNovo[];
  aoVer: (ids: string[]) => void;
  enviando: boolean;
  erro: string;
};

/**
 * Os feedbacks que o profissional ainda não leu, abertos dentro da linha do
 * paciente. Uma tabela leve, em colunas: o dia (alinhado com o nome do paciente),
 * o exercício, a observação, a nota em pontos e, à direita dela, o visto. Com
 * mais de um, "Marcar todos como vistos" fecha a lista, à direita. Com o modo
 * seguro, a observação não vem do servidor e a coluna fica vazia.
 */
export function FeedbacksNovos({ feedbacks, aoVer, enviando, erro }: Props) {
  return (
    <div className={styles.feedbacks}>
      <ol className={styles.lista}>
        {feedbacks.map((f) => (
          <li key={f.id} className={styles.linha}>
            <span className={styles.data}>{dataCurta(f.dia)}</span>
            <span className={styles.exercicio}>{f.exercicio}</span>
            <span className={styles.observacao}>{f.observacao ? `“${f.observacao}”` : <span className={styles.semObservacao}>Sem observação</span>}</span>
            <span className={styles.nota}>
              <Dificuldade valor={f.dificuldade} />
            </span>
            <button
              type="button"
              className={styles.ver}
              onClick={() => aoVer([f.id])}
              disabled={enviando}
              aria-label={`Marcar como visto: ${f.exercicio}, ${dataCurta(f.dia)}`}
              title="Marcar como visto"
            >
              <Simbolo nome="check" tamanho={1.1} />
            </button>
          </li>
        ))}
      </ol>
      {erro && <Callout tom="erro">{erro}</Callout>}
      {feedbacks.length > 1 && (
        <Pilula icone="done_all" className={styles.todos} onClick={() => aoVer(feedbacks.map((f) => f.id))} disabled={enviando}>
          Marcar todos como vistos
        </Pilula>
      )}
    </div>
  );
}
