import type { CSSProperties } from 'react';
import styles from './BarChart.module.css';

export type BarraDado = {
  /** Chave estável. Sem ela, reordenar a lista remonta e as barras piscam. */
  id: string;
  rotulo: string;
  valor: number;
  /** Linha de apoio à direita do rótulo, quando o rótulo sozinho não basta. */
  detalhe?: string;
};

type BarChartProps = {
  dados: readonly BarraDado[];
  /** Sufixo do valor ("fisioterapeutas"), lido junto pelo leitor de tela. */
  unidade?: string;
  /** O que mostrar quando não há nada a medir. */
  vazio?: string;
  className?: string;
};

/**
 * Gráfico de barras HORIZONTAIS.
 *
 * ---- Por que horizontal ----
 *
 * Os rótulos aqui são nomes ("CREFITO-3 · SP"), não datas. Em barras verticais um
 * nome desses ou gira 45°, ou quebra, ou é truncado, e as três saídas custam
 * legibilidade; deitado, ele ocupa a linha inteira e é lido do jeito normal.
 * Barra vertical serve para série temporal, onde a ordem no eixo é o assunto.
 *
 * ---- É uma LISTA, e é isso que o torna acessível ----
 *
 * Rótulo e valor são texto de verdade no DOM, e a barra é decoração dimensionada
 * por CSS. Um leitor de tela lê "CREFITO-3 · SP, 12 fisioterapeutas" sem precisar
 * de uma linha de ARIA, e a página continua legível se o CSS não carregar. A
 * alternativa comum, desenhar tudo em SVG e descrever por `aria-label`, obriga a
 * manter duas versões da mesma informação em dia.
 *
 * ---- Sem biblioteca ----
 *
 * O projeto já recusou Three.js duas vezes e GSAP uma, por peso no pacote. Uma
 * barra é uma div com largura proporcional; importar uma biblioteca de gráficos
 * para isso custaria mais que o hero inteiro.
 *
 * ---- A proporção é do MAIOR, não do total ----
 *
 * Barra de comparação responde "qual o maior e por quanto". Dividir pelo total
 * responde "que fatia cada um representa", que é pergunta de gráfico de pizza, e
 * com dez itens deixaria todas as barras curtas e indistinguíveis.
 */
export function BarChart({ dados, unidade, vazio = 'Nada a medir ainda.', className }: BarChartProps) {
  if (dados.length === 0) {
    return <p className={styles.vazio}>{vazio}</p>;
  }

  /* Piso de 1: com todos os valores em zero, dividir pelo maior seria divisão por
     zero e a barra viraria `NaN%`. Com o piso, todas ficam vazias, que é a
     leitura correta de "ninguém tem nenhum". */
  const maior = Math.max(1, ...dados.map((d) => d.valor));

  return (
    <ul className={[styles.lista, className].filter(Boolean).join(' ')}>
      {dados.map((dado) => (
        <li key={dado.id} className={styles.item}>
          <div className={styles.cabecalho}>
            <span className={styles.rotulo}>
              {dado.rotulo}
              {dado.detalhe && <span className={styles.detalhe}>{dado.detalhe}</span>}
            </span>
            <span className={styles.valor}>
              {dado.valor}
              {unidade && <span className="sr-only"> {unidade}</span>}
            </span>
          </div>

          {/* Trilho em poço e barra por cima: é o vocabulário do sistema para
              "área que recebe conteúdo". Decoração pura, então fora da árvore de
              acessibilidade — o número ao lado já diz tudo o que ela mostra. */}
          <span className={styles.trilho} aria-hidden="true">
            <span
              className={styles.barra}
              style={{ '--proporcao': `${(dado.valor / maior) * 100}%` } as CSSProperties}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
