import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './Carrossel.module.css';

export type ItemDoCarrossel = {
  id: string;
  nome: string;
  /** Um aviso curto no nome ("2 novas"), que aparece mesmo com o item fora da vista. */
  marca?: string;
};

type Props = {
  /** O que o carrossel mostra, para o leitor de tela ("Exercícios do acompanhamento"). */
  rotulo: string;
  itens: readonly ItemDoCarrossel[];
  children: (indice: number) => ReactNode;
};

/**
 * Um item por vez, na largura toda, com respiro: em cima, as setas e os nomes de
 * todos (o nome é atalho e indicador ao mesmo tempo, e carrega a marca do que é
 * novo); embaixo, o item escolhido, que entra deslizando do lado de onde veio.
 * Semântica de abas (setas do teclado andam entre os nomes): é o que o leitor
 * de tela já sabe ler. Só o item da vez existe, então a altura é sempre a dele.
 */
export function Carrossel({ rotulo, itens, children }: Props) {
  const [escolhido, setEscolhido] = useState(0);
  const [direcao, setDirecao] = useState<'frente' | 'tras'>('frente');
  const nomes = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const atual = Math.min(escolhido, itens.length - 1);

  function ir(indice: number, focar = false) {
    const destino = (indice + itens.length) % itens.length;
    setDirecao(destino >= atual ? 'frente' : 'tras');
    setEscolhido(destino);
    if (focar) nomes.current[destino]?.focus({ preventScroll: true });
  }

  // O nome escolhido fica à vista na faixa: ela rola de lado sozinha, sem mexer na página.
  useEffect(() => {
    const botao = nomes.current[atual];
    const faixa = botao?.parentElement;
    if (!botao || !faixa) return;
    const folga = 16;
    if (botao.offsetLeft - folga < faixa.scrollLeft) faixa.scrollTo({ left: botao.offsetLeft - folga });
    else if (botao.offsetLeft + botao.offsetWidth + folga > faixa.scrollLeft + faixa.clientWidth)
      faixa.scrollTo({ left: botao.offsetLeft + botao.offsetWidth + folga - faixa.clientWidth });
  }, [atual]);

  function teclar(ev: KeyboardEvent) {
    const passos: Record<string, number> = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: itens.length - 1 };
    if (!(ev.key in passos)) return;
    ev.preventDefault();
    ir(passos[ev.key], true);
  }

  if (itens.length === 0) return null;

  return (
    <div className={styles.carrossel}>
      <div className={styles.navegacao}>
        <button type="button" className={styles.seta} onClick={() => ir(atual - 1)} aria-label="Anterior" disabled={itens.length < 2}>
          <Simbolo nome="chevron_left" tamanho={1.3} />
        </button>
        <div className={styles.nomes} role="tablist" aria-label={rotulo} onKeyDown={teclar}>
          {itens.map((item, i) => (
            <button
              key={item.id}
              ref={(el) => {
                nomes.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-nome-${i}`}
              aria-selected={i === atual}
              aria-controls={`${id}-item`}
              tabIndex={i === atual ? 0 : -1}
              className={styles.nome}
              onClick={() => ir(i)}
            >
              <span className={styles.texto}>{item.nome}</span>
              {item.marca && <span className={styles.marca}>{item.marca}</span>}
            </button>
          ))}
        </div>
        <span className={styles.posicao} aria-hidden="true">
          {atual + 1}/{itens.length}
        </span>
        <button type="button" className={styles.seta} onClick={() => ir(atual + 1)} aria-label="Próximo" disabled={itens.length < 2}>
          <Simbolo nome="chevron_right" tamanho={1.3} />
        </button>
      </div>

      <div
        key={itens[atual].id}
        id={`${id}-item`}
        role="tabpanel"
        aria-labelledby={`${id}-nome-${atual}`}
        className={styles.item}
        data-direcao={direcao}
      >
        {children(atual)}
      </div>
    </div>
  );
}
