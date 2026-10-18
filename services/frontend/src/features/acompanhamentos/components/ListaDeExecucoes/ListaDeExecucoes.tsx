import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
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
 * ainda não viu traz, à esquerda da nota, a etiqueta "novo" e o botão de dar por
 * visto (ENG-03, ACO-08).
 */
export function ListaDeExecucoes({ execucoes, aoVer, limite = 20 }: Props) {
  if (execucoes.length === 0) return <p className={styles.vazio}>Nenhuma execução ainda.</p>;
  return (
    <ol className={styles.lista}>
      {execucoes.slice(0, limite).map((e) => {
        const novo = Boolean(aoVer) && !e.vistoPeloProfissional && e.dificuldade !== null;
        return (
          <li key={e.id} className={styles.execucao} data-novo={novo || undefined}>
            <span className={styles.data}>{dataCurta(e.dia)}</span>
            <span className={styles.corpo}>
              <span className={styles.nome}>{e.exercicio}</span>
              {e.observacao && <span className={styles.observacao}>“{e.observacao}”</span>}
            </span>
            <span className={styles.lado}>
              {novo && aoVer && (
                <>
                  <span className={styles.novo}>novo</span>
                  <button type="button" className={styles.ver} onClick={() => aoVer(e.id)} aria-label={`Marcar como visto: ${e.exercicio}, ${dataCurta(e.dia)}`} title="Marcar como visto">
                    <Simbolo nome="check" tamanho={1.1} />
                  </button>
                </>
              )}
              <Dificuldade valor={e.dificuldade} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
