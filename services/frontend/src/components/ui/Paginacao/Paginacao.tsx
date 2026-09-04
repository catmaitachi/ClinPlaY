import { Button } from '../Button/Button';
import { ArrowLeftIcon, ArrowRightIcon } from '../icons';
import styles from './Paginacao.module.css';

type PaginacaoProps = {
  /** 1-indexada, como o rótulo que a pessoa lê. */
  pagina: number;
  totalPaginas: number;
  /** Quantos itens existem ao todo, para a frase de contexto. */
  total: number;
  /**
   * Itens por página, DITO e não deduzido.
   *
   * A primeira versão calculava `total / totalPaginas`, e o número saía errado em
   * toda lista cuja última página não estivesse cheia: 18 itens em 2 páginas dava
   * 9, e a frase anunciava "1–9" embaixo de dez linhas. Divisão só recupera o
   * tamanho da página quando ela divide exato, que é o caso que nunca acontece.
   */
  porPagina: number;
  /** Do que é a lista ("conselhos"), no plural. */
  unidade: string;
  onMudar: (pagina: number) => void;
};

/**
 * Paginação de lista.
 *
 * ---- Anterior/próxima, e não uma régua de números ----
 *
 * A régua de páginas ("1 2 3 … 47") serve a quem sabe em qual página está o que
 * procura, e isso quase nunca é verdade numa lista ordenada por nome: quem procura
 * um item usa a BUSCA, que está logo acima. Para quem só está percorrendo, dois
 * botões e a posição atual bastam, e cabem no mobile sem virar uma fila de alvos
 * de 24px.
 *
 * ---- A frase diz o RECORTE, não só a página ----
 *
 * "1–10 de 47 conselhos" responde de uma vez onde a pessoa está, quanto falta e
 * qual é o tamanho do todo. "Página 1 de 5" responde só a primeira, e obriga a
 * multiplicar de cabeça para saber as outras duas.
 *
 * ---- Ela é `<nav>` e anuncia a mudança ----
 *
 * O leitor de tela precisa saber que a lista mudou embaixo dele: os botões dizem
 * para onde vão, e o estado atual é texto de verdade, não um `aria-label`.
 */
export function Paginacao({
  pagina,
  totalPaginas,
  total,
  porPagina,
  unidade,
  onMudar,
}: PaginacaoProps) {
  /* Uma página só não é paginação: são dois botões desligados ocupando uma linha
     para informar que não há para onde ir. */
  if (totalPaginas <= 1) return null;

  const primeiro = (pagina - 1) * porPagina + 1;
  const ultimo = Math.min(pagina * porPagina, total);

  return (
    <nav className={styles.barra} aria-label={`Paginação de ${unidade}`}>
      <p className={styles.recorte} aria-live="polite">
        {primeiro}–{ultimo} de {total} {unidade}
      </p>

      <div className={styles.botoes}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          inline
          disabled={pagina <= 1}
          onClick={() => onMudar(pagina - 1)}
        >
          <ArrowLeftIcon size={15} aria-hidden="true" />
          Anterior
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          inline
          disabled={pagina >= totalPaginas}
          onClick={() => onMudar(pagina + 1)}
        >
          Próxima
          <ArrowRightIcon size={15} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
