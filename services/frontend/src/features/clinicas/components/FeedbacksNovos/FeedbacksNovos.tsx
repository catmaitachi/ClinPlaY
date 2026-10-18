import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useAcao } from '../../../../hooks/useAcao';
import { dataCurta } from '../../../acompanhamentos/formato';
import { marcarFeedbacksComoVistos, mensagemDeErro } from '../../api';
import type { FeedbackNovo } from '../../types';
import styles from './FeedbacksNovos.module.css';

type Props = { feedbacks: FeedbackNovo[]; aoConcluir: () => void };

/**
 * Os feedbacks que o profissional ainda não leu, abertos dentro da linha do
 * paciente: ler e marcar como visto sem trocar de tela. Com o modo seguro, a
 * observação não vem do servidor e a linha diz só a dificuldade.
 */
export function FeedbacksNovos({ feedbacks, aoConcluir }: Props) {
  const acao = useAcao(mensagemDeErro);
  async function marcar() {
    const r = await acao.executar(() => marcarFeedbacksComoVistos(feedbacks.map((f) => f.id)), '');
    if (r.ok) aoConcluir();
  }
  return (
    <div className={styles.feedbacks}>
      <ul className={styles.lista}>
        {feedbacks.map((f) => (
          <li key={f.id} className={styles.feedback}>
            <span className={styles.nota} aria-label={`Dificuldade ${f.dificuldade} de 5`}>
              {f.dificuldade}
            </span>
            <span className={styles.texto}>
              <span className={styles.exercicio}>
                {f.exercicio} <span className={styles.dia}>· {dataCurta(f.dia)}</span>
              </span>
              {f.observacao && <span className={styles.observacao}>“{f.observacao}”</span>}
            </span>
          </li>
        ))}
      </ul>
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      <Button type="button" variant="primary" size="sm" inline onClick={() => void marcar()} disabled={acao.enviando} className={styles.tecla}>
        {acao.enviando ? 'Marcando…' : feedbacks.length === 1 ? 'Marcar como visto' : 'Marcar todos como vistos'}
      </Button>
    </div>
  );
}
