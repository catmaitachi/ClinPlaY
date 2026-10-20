import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { dataCurta } from '../../formato';
import type { ExecucaoDto } from '../../types';
import styles from './ListaDeExecucoes.module.css';

type Execucao = Pick<ExecucaoDto, 'id' | 'exercicio' | 'dia' | 'dificuldade' | 'observacao' | 'vistoPeloProfissional'>;

type Props = {
  execucoes: readonly Execucao[];
  /** O profissional vê a marca de "novo" e pode dar o feedback por visto. */
  aoVer?: (id: string) => void;
  limite?: number;
  /** A lista já é de um exercício só: a linha não repete o nome dele. */
  semExercicio?: boolean;
  /** Todos são novos (os feedbacks abertos na linha do paciente): a etiqueta "novo" repetiria. */
  semMarcaDeNovo?: boolean;
  /**
   * Marcar de uma vez tudo o que é novo. Com mais de um novo, a pílula "Marcar tudo como
   * visto" abre a lista, à direita: é o mesmo lugar nas janelas de Execuções e de
   * Feedbacks, que usam esta lista igual (padronizadas em 19/10/2026).
   */
  aoVerTodas?: (ids: string[]) => void;
  /** Uma marcação a caminho: os vistos ficam desligados até ela voltar. */
  enviando?: boolean;
};

/** A dificuldade em cinco pontos e o número: o desenho e o dado, para quem lê de relance. Onde o espaço é pouco, só os pontos. */
export function Dificuldade({ valor, semNumero = false }: { valor: number | null; semNumero?: boolean }) {
  if (valor === null) return <span className={styles.semFeedback}>sem feedback</span>;
  return (
    <span className={styles.dificuldade} aria-label={`Dificuldade ${valor} de 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={styles.pontoDificuldade} data-cheio={i < valor || undefined} aria-hidden="true" />
      ))}
      {!semNumero && <span aria-hidden="true">{valor}</span>}
    </span>
  );
}

/**
 * As execuções do acompanhamento, da mais recente para a mais antiga: o dia, o
 * exercício, a observação e a dificuldade. Para o profissional, o feedback que ele
 * ainda não viu traz, à esquerda da nota, a etiqueta "novo" e o botão de dar por
 * visto (ENG-03, ACO-08).
 */
export function ListaDeExecucoes({ execucoes, aoVer, limite = 20, semExercicio = false, semMarcaDeNovo = false, aoVerTodas, enviando = false }: Props) {
  if (execucoes.length === 0) return <p className={styles.vazio}>Nenhuma execução ainda.</p>;
  const novas = aoVer ? execucoes.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null) : [];
  return (
    <div className={styles.bloco}>
      {aoVerTodas && novas.length > 1 && (
        <div className={styles.barra}>
          <Pilula icone="done_all" onClick={() => aoVerTodas(novas.map((e) => e.id))} disabled={enviando}>
            Marcar tudo como visto
          </Pilula>
        </div>
      )}
    <ol className={styles.lista}>
      {execucoes.slice(0, limite).map((e) => {
        const novo = Boolean(aoVer) && !e.vistoPeloProfissional && e.dificuldade !== null;
        return (
          <li key={e.id} className={styles.execucao} data-novo={novo || undefined}>
            <span className={styles.data}>{dataCurta(e.dia)}</span>
            <span className={styles.corpo}>
              {!semExercicio && <span className={styles.nome}>{e.exercicio}</span>}
              {e.observacao ? (
                <span className={styles.observacao}>“{e.observacao}”</span>
              ) : (
                semExercicio && <span className={styles.semObservacao}>Sem observação</span>
              )}
            </span>
            <span className={styles.lado}>
              {novo && aoVer && (
                <>
                  {!semMarcaDeNovo && <span className={styles.novo}>novo</span>}
                  <button type="button" className={styles.ver} onClick={() => aoVer(e.id)} disabled={enviando} aria-label={`Marcar como visto: ${e.exercicio}, ${dataCurta(e.dia)}`} title="Marcar como visto">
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
    </div>
  );
}
