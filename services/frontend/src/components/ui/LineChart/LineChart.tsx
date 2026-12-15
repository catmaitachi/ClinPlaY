import type { CSSProperties } from 'react';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './LineChart.module.css';

export type PontoDaLinha = {
  /** Chave estável. */
  id: string;
  /** Curto, embaixo do ponto ("12 out"). */
  rotulo: string;
  /** `null` é "sem dado": a linha se interrompe ali em vez de cair a zero. */
  valor: number | null;
  /** Por extenso, para o leitor de tela ("Semana de 12 de outubro"). */
  descricao?: string;
};

type LineChartProps = {
  pontos: readonly PontoDaLinha[];
  /** O nome da série, que o leitor de tela anuncia antes dos pontos. */
  rotulo: string;
  /** Régua fixa: 100 para porcentagem, 5 para dificuldade. */
  maximo: number;
  minimo?: number;
  /** As linhas de referência ao fundo, com o valor à esquerda. */
  marcas?: readonly number[];
  /** Como o valor aparece ("62%"); o leitor de tela lê o mesmo texto. */
  formatar?: (valor: number) => string;
  /** O que dizer quando nenhum ponto tem valor: o título do aviso que fica dentro da moldura do gráfico. */
  vazio?: string;
  /** Por que não há dado, ou quando passa a haver: a segunda linha do aviso. Sem ela, só o título. */
  vazioDica?: string;
  /** Mais baixo e com menos rótulos, para caber ao lado de outros dados. */
  compacto?: boolean;
  /** Estica na altura do contêiner (que precisa ter altura): o gráfico ao lado de um bloco de texto, da altura dele. */
  preencher?: boolean;
  /** `perigo` pinta a série de vermelho: o número que está mal, e não só mais um. */
  tom?: 'perigo';
  className?: string;
};

/** Margem lateral em % da largura, para o primeiro e o último ponto não encostarem na borda. */
const MARGEM = 5;

/**
 * Gráfico de LINHA, para o que anda no tempo (adesão e dificuldade por semana).
 *
 * Segue o contrato do `BarChart`: o que se lê é texto no DOM, uma lista com o
 * valor e o rótulo de cada ponto, e o desenho é decoração. A linha é um SVG
 * esticado na caixa (`preserveAspectRatio="none"`) com traço que não estica
 * (`vector-effect`); os pontos e os rótulos são HTML posicionados pelas mesmas
 * porcentagens, então não deformam como deformariam dentro do SVG.
 *
 * Valor ausente interrompe a linha: uma semana sem feedback não é dificuldade
 * zero, e ligar os vizinhos inventaria um caminho que ninguém percorreu.
 *
 * Sem nenhum valor, o gráfico NÃO some numa frase: a moldura fica (a régua, as
 * semanas embaixo, a altura) e o aviso entra dentro dela. Uma frase solta não
 * reserva o lugar, e a célula pulava de 1,5rem para 9rem quando o dado chegava (a
 * mesma regra do carregamento, em "Carregamento tem a forma do que vem"). A linha
 * nunca é desenhada, nem pontilhada: um traço de enfeite lê como zero.
 *
 * Sem biblioteca, pelo mesmo motivo do `BarChart`.
 */
export function LineChart({ pontos, rotulo, maximo, minimo = 0, marcas = [], formatar = String, vazio = 'Nada a medir ainda.', vazioDica, compacto, preencher, tom, className }: LineChartProps) {
  const semDado = pontos.every((p) => p.valor === null);
  const n = pontos.length;
  const x = (i: number) => (n === 1 ? 50 : MARGEM + (i * (100 - 2 * MARGEM)) / (n - 1));
  const y = (v: number) => (Math.min(Math.max(v, minimo), maximo) - minimo) / (maximo - minimo || 1) * 100;

  // Trechos contínuos: cada `null` fecha um e abre o próximo.
  const trechos: Array<Array<[number, number]>> = [[]];
  pontos.forEach((p, i) => {
    if (p.valor === null) trechos.push([]);
    else trechos.at(-1)!.push([x(i), 100 - y(p.valor)]);
  });
  const visiveis = trechos.filter((t) => t.length > 0);
  const ultimoComValor = pontos.findLastIndex((p) => p.valor !== null);
  // Com muitos pontos numa caixa estreita, só o primeiro e o último rótulo ficam à vista; os outros seguem para o leitor de tela.
  const todosOsRotulos = !compacto || n <= 5;

  return (
    <div className={[styles.area, className].filter(Boolean).join(' ')} data-compacto={compacto || undefined} data-preencher={preencher || undefined} data-vazio={semDado || undefined} data-tom={tom}>
      <div className={styles.plot}>
        <div className={styles.grade} aria-hidden="true">
          {marcas.map((m) => (
            <span key={m} className={styles.marca} style={{ '--y': y(m) } as CSSProperties}>
              <span className={styles.valorDaMarca}>{formatar(m)}</span>
            </span>
          ))}
        </div>

        <svg className={styles.desenho} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {visiveis.map((t, i) => (
            <path
              key={`a${i}`}
              className={styles.preenchimento}
              d={`M${t[0][0]},100 ${t.map(([px, py]) => `L${px},${py}`).join(' ')} L${t.at(-1)![0]},100 Z`}
            />
          ))}
          {visiveis.map((t, i) => (
            <polyline key={`l${i}`} className={styles.linha} points={t.map(([px, py]) => `${px},${py}`).join(' ')} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>

        {semDado && (
          <div className={styles.semDado}>
            <Simbolo nome="monitoring" tamanho={1.6} className={styles.semDadoIcone} />
            <p className={styles.semDadoTexto}>
              <strong className={styles.semDadoTitulo}>{vazio}</strong>
              {vazioDica && <span className={styles.semDadoDica}>{vazioDica}</span>}
            </p>
          </div>
        )}

        {n > 0 && (
          <ul className={styles.pontos} aria-label={rotulo}>
            {pontos.map((p, i) => {
              const rotuloVisivel = todosOsRotulos || i === 0 || i === n - 1;
              const valorVisivel = !compacto || i === ultimoComValor;
              return (
                <li
                  key={p.id}
                  className={styles.ponto}
                  style={{ '--x': x(i), '--y': p.valor === null ? 0 : y(p.valor) } as CSSProperties}
                  data-ultimo={i === ultimoComValor || undefined}
                  // Muitos pontos: os alternados podem esconder o rótulo quando o gráfico estreita (CSS).
                  data-alterna={(n > 6 && (i % 2 === 1 || i === n - 2) && i !== n - 1) || undefined}
                >
                  {p.descricao && <span className="sr-only">{p.descricao}: </span>}
                  {p.valor === null ? (
                    <span className="sr-only">sem dado</span>
                  ) : (
                    <>
                      <span className={styles.marcador} aria-hidden="true" />
                      <span className={valorVisivel ? styles.valor : 'sr-only'}>{formatar(p.valor)}</span>
                    </>
                  )}
                  <span className={rotuloVisivel ? styles.rotulo : 'sr-only'} aria-hidden={p.descricao ? 'true' : undefined}>
                    {p.rotulo}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
