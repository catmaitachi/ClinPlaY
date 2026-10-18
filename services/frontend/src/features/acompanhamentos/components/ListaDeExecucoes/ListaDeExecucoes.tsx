import { Button } from '../../../../components/ui/Button/Button';
import { dataCurta } from '../../formato';
import type { ExecucaoDto } from '../../types';
import styles from './ListaDeExecucoes.module.css';

type Props = {
  execucoes: readonly ExecucaoDto[];
  /** O profissional vê a marca de "novo" e pode dar o feedback por visto. */
  aoVer?: (id: string) => void;
  limite?: number;
};

/** A dificuldade em cinco pontos e o número: o desenho e o dado, para quem lê de relance. */
export function Dificuldade({ valor }: { valor: number | null }) {
  if (valor === null) return <span className={styles.semFeedback}>sem feedback</span>;
  return (
    <span className={styles.dificuldade} aria-label={`Dificuldade ${valor} de 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={styles.pontoDificuldade} data-cheio={i < valor || undefined} aria-hidden="true" />
      ))}
      <span aria-hidden="true">{valor}</span>
    </span>
  );
}

/**
 * As execuções do tratamento, da mais recente para a mais antiga: o dia, o
 * exercício, a observação e a dificuldade. Para o profissional, o feedback que ele
 * ainda não viu vem marcado, com o "marcar como visto" na linha (ENG-03, ACO-08).
 */
export function ListaDeExecucoes({ execucoes, aoVer, limite = 20 }: Props) {
  if (execucoes.length === 0) return <p className={styles.vazio}>Nenhuma execução ainda.</p>;
  return (
    <ol className={styles.lista}>
      {execucoes.slice(0, limite).map((e) => {
        const novo = Boolean(aoVer) && !e.vistoPeloProfissional && e.dificuldade !== null;
        return (
          <li key={e.id} className={styles.execucao}>
            <span className={styles.data}>
              {dataCurta(e.dia)}
              {novo && <span className={styles.novo}>novo</span>}
            </span>
            <span className={styles.corpo}>
              <span className={styles.nome}>{e.exercicio}</span>
              {e.observacao && <span className={styles.observacao}>“{e.observacao}”</span>}
            </span>
            <Dificuldade valor={e.dificuldade} />
            {novo && aoVer && (
              <Button type="button" variant="link" inline size="sm" onClick={() => aoVer(e.id)} className={styles.ver}>
                Marcar como visto
              </Button>
            )}
          </li>
        );
      })}
    </ol>
  );
}
