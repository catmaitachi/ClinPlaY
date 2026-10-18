import { useEffect, useRef, useState, type RefObject } from 'react';
import { aproximar, senoEntraSai } from '../../../motor/curvas';
import { inscrever } from '../../../motor/motor';
import { movimentoReduzido } from '../../../motor/preferencias';
import {
  CONFIGURACAO_DE_EXEMPLO,
  ajustar,
  momentoEm,
  type Campo,
  type ConfiguracaoDaPrevia,
  type Fase,
  type Momento,
} from './roteiro';

/** A esfera vai deste tamanho, na volta, até 1, no fim da ida. */
export const ESCALA_MINIMA = 0.76;

/** O que a tela mostra em números inteiros: só muda algumas vezes por segundo. */
export interface Leitura {
  fase: Fase;
  serie: number;
  repeticao: number;
  segundosDaFase: number;
  segundosTotais: number;
}

function leituraDe(momento: Momento): Leitura {
  return {
    fase: momento.fase,
    serie: momento.serie,
    repeticao: momento.repeticao,
    segundosDaFase: Math.ceil(momento.restaNaFase),
    segundosTotais: Math.ceil(momento.restaTotal),
  };
}

function mesmaLeitura(a: Leitura, b: Leitura): boolean {
  return (
    a.fase === b.fase &&
    a.serie === b.serie &&
    a.repeticao === b.repeticao &&
    a.segundosDaFase === b.segundosDaFase &&
    a.segundosTotais === b.segundosTotais
  );
}

function escalaEm(momento: Momento): number {
  const curso = 1 - ESCALA_MINIMA;
  if (momento.fase === 'ida') return ESCALA_MINIMA + curso * senoEntraSai(momento.progresso);
  if (momento.fase === 'volta') return 1 - curso * senoEntraSai(momento.progresso);
  return ESCALA_MINIMA;
}

/**
 * A prévia do minijogo Bolha. O tempo dela é a soma dos quadros que o motor
 * entrega enquanto `palco` está na tela, então ela pausa sozinha fora da tela e
 * com a aba em segundo plano. A escala vai direto para o estilo de `esfera`, a
 * cada quadro, sem passar pelo React.
 */
export function usePrevia(palco: RefObject<HTMLElement | null>, esfera: RefObject<HTMLElement | null>) {
  const [config, setConfig] = useState<ConfiguracaoDaPrevia>(CONFIGURACAO_DE_EXEMPLO);
  const [pausada, setPausada] = useState(false);
  const [leitura, setLeitura] = useState(() => leituraDe(momentoEm(CONFIGURACAO_DE_EXEMPLO, 0)));

  const estado = useRef({
    config: CONFIGURACAO_DE_EXEMPLO as ConfiguracaoDaPrevia,
    tempo: 0,
    pausada: false,
    escala: ESCALA_MINIMA,
    leitura,
  });

  useEffect(() => {
    return inscrever(({ delta }) => {
      const e = estado.current;
      if (!e.pausada && e.leitura.fase !== 'concluida') e.tempo += delta;
      const momento = momentoEm(e.config, e.tempo);

      const bola = esfera.current;
      if (bola) {
        if (movimentoReduzido.ler()) {
          /* Sem animação contínua: a folha de estilo dá o tamanho fixo. */
          if (bola.style.transform) bola.style.transform = '';
        } else {
          const alvo = escalaEm(momento);
          const noRitmo = momento.fase === 'ida' || momento.fase === 'volta';
          /* Fora do ritmo (recomeço, descanso, fim) a esfera assenta em vez de saltar. */
          e.escala = noRitmo && Math.abs(alvo - e.escala) < 0.02 ? alvo : aproximar(e.escala, alvo, delta);
          bola.style.transform = `scale(${e.escala.toFixed(4)})`;
        }
      }

      const nova = leituraDe(momento);
      if (!mesmaLeitura(e.leitura, nova)) {
        e.leitura = nova;
        setLeitura(nova);
      }
    }, palco.current);
  }, [palco, esfera]);

  function alternarPausa() {
    estado.current.pausada = !estado.current.pausada;
    setPausada(estado.current.pausada);
  }

  function recomecar() {
    estado.current.tempo = 0;
    estado.current.pausada = false;
    setPausada(false);
  }

  /** Mudar um tempo recomeça a prévia pela contagem (LAN-P7). */
  function ajustarCampo(campo: Campo, direcao: 1 | -1) {
    const nova = ajustar(estado.current.config, campo, direcao);
    if (nova[campo] === estado.current.config[campo]) return;
    estado.current.config = nova;
    setConfig(nova);
    recomecar();
  }

  return { config, leitura, pausada, alternarPausa, recomecar, ajustarCampo };
}
