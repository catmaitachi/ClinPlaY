import type { CSSProperties } from 'react';
import styles from './BarChart.module.css';

export type BarraDado = {
  /** Chave estável. Sem ela, reordenar a lista remonta e as colunas piscam. */
  id: string;
  /** Curto: ele vive embaixo de uma coluna de ~4rem. O nome completo é da lista. */
  rotulo: string;
  /** Segunda linha do rótulo, quando uma palavra só não distingue. */
  detalhe?: string;
  valor: number;
  /** Nome por extenso, para quem lê a página com leitor de tela. */
  descricao?: string;
};

type BarChartProps = {
  dados: readonly BarraDado[];
  /** Sufixo do valor ("fisioterapeutas"), lido junto pelo leitor de tela. */
  unidade?: string;
  /** O que mostrar quando não há nada a medir. */
  vazio?: string;
  className?: string;
  /**
   * Topo fixo da escala. Sem ele, a proporção é do maior valor (comparação); com
   * ele, de uma régua conhecida, como 100 para porcentagem e 5 para dificuldade,
   * onde uma semana de 60% não pode aparecer cheia.
   */
  maximo?: number;
};

/**
 * Gráfico de barras VERTICAIS.
 *
 * ---- Por que colunas, e não barras deitadas ----
 *
 * A primeira versão era horizontal, e o argumento era bom: rótulo que é nome
 * ("CREFITO-3 · SP") cabe deitado e não precisa girar. O que mudou foi a CAIXA. O
 * gráfico passou a ocupar um retângulo de largura cheia, e ali uma barra deitada
 * atravessa mil pixels para representar 42 — muita tinta para pouca informação, e
 * a comparação entre a maior e a menor vira uma corrida de linhas.
 *
 * Em pé, a mesma comparação acontece na altura, que é curta, e a largura sobrando
 * vira o que ela deve ser: espaço entre as colunas.
 *
 * O rótulo encolheu junto, e é o que torna a virada possível: embaixo da coluna
 * vai só o que distingue uma da outra (a região e a UF), porque o nome completo
 * está na lista logo abaixo. **Gráfico compara, lista detalha** — repetir o nome
 * inteiro nos dois obrigaria a girar o texto, que é justamente o defeito que a
 * versão deitada evitava.
 *
 * ---- É uma LISTA, e é isso que o torna acessível ----
 *
 * Rótulo e valor são texto de verdade no DOM, e a coluna é decoração dimensionada
 * por CSS. Um leitor de tela lê "CREFITO-3, SP, 12 fisioterapeutas" sem precisar
 * de uma linha de ARIA, e a página continua legível se o CSS não carregar. A
 * alternativa comum, desenhar tudo em SVG e descrever por `aria-label`, obriga a
 * manter duas versões da mesma informação em dia.
 *
 * ---- Sem biblioteca ----
 *
 * O projeto já recusou Three.js duas vezes e GSAP uma, por peso no pacote. Uma
 * coluna é uma div com altura proporcional; importar uma biblioteca de gráficos
 * para isso custaria mais que o hero inteiro.
 *
 * ---- A proporção é do MAIOR, não do total ----
 *
 * Barra de comparação responde "qual o maior e por quanto". Dividir pelo total
 * responde "que fatia cada um representa", que é pergunta de gráfico de pizza, e
 * com uma dezena de itens deixaria todas as colunas curtas e indistinguíveis.
 */
export function BarChart({ dados, unidade, vazio = 'Nada a medir ainda.', className, maximo }: BarChartProps) {
  if (dados.length === 0) {
    return <p className={styles.vazio}>{vazio}</p>;
  }

  /* Piso de 1: com todos os valores em zero, dividir pelo maior seria divisão por
     zero e a coluna viraria `NaN%`. Com o piso, todas ficam vazias, que é a
     leitura correta de "ninguém tem nenhum". */
  const maior = maximo ?? Math.max(1, ...dados.map((d) => d.valor));

  return (
    /* A área rola na horizontal quando as colunas não cabem: com trinta conselhos
       elas prefeririam deslizar a virar fios de um pixel. */
    <div className={[styles.area, className].filter(Boolean).join(' ')}>
      <ul className={styles.colunas}>
        {dados.map((dado) => (
          <li key={dado.id} className={styles.coluna}>
            <span className={styles.valor}>
              {dado.valor}
              {unidade && <span className="sr-only"> {unidade}</span>}
            </span>

            {/* Trilho em poço e coluna por cima: é o vocabulário do sistema para
                "área que recebe conteúdo". Decoração pura, então fora da árvore
                de acessibilidade — o número acima já diz o que ela mostra. */}
            <span className={styles.trilho} aria-hidden="true">
              <span
                className={styles.barra}
                style={{ '--proporcao': `${(dado.valor / maior) * 100}%` } as CSSProperties}
              />
            </span>

            <span className={styles.rotulo}>
              {dado.descricao && <span className="sr-only">{dado.descricao}, </span>}
              <span aria-hidden={dado.descricao ? 'true' : undefined}>{dado.rotulo}</span>
              {dado.detalhe && <span className={styles.detalhe}>{dado.detalhe}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
