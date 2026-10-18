import { useCallback, useEffect, useRef, useState } from 'react';
import { type EstadoDoJogador, momentoAtual, reduzir, type Acao } from '../../../lib/minijogos/jogador';
import {
  CONTAGEM_INICIAL,
  type ConfiguracaoDeTempos,
  type Fase,
  type Momento,
  duracaoDaExecucao,
} from '../../../lib/minijogos/roteiro';
import { segundosParaLer } from '../apresentacao';

/** O que a tela mostra em texto; muda no máximo uma vez por segundo. */
export type Exibicao = {
  tag: EstadoDoJogador['tag'];
  fase: Fase;
  serie: number;
  repeticao: number;
  segundos: number;
};

type Opcoes = {
  config: ConfiguracaoDeTempos;
  /** `'quadro'` desenha a cada `requestAnimationFrame`; um número atualiza o texto nesse intervalo. */
  intervalo: number | 'quadro';
  /** Chamado a cada atualização com o momento e a fração já feita da execução; escreve no DOM, nunca em estado. */
  desenhar: (momento: Momento, fracaoFeita: number) => void;
  aoConcluir: () => void;
};

function exibicaoDe(estado: EstadoDoJogador): Exibicao | null {
  const m = momentoAtual(estado);
  if (!m) return null;
  return { tag: estado.tag, fase: m.fase, serie: m.serie, repeticao: m.repeticao, segundos: segundosParaLer(m.restaNaFase) };
}

function mesmaExibicao(a: Exibicao | null, b: Exibicao | null): boolean {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.tag === b.tag &&
      a.fase === b.fase &&
      a.serie === b.serie &&
      a.repeticao === b.repeticao &&
      a.segundos === b.segundos)
  );
}

/**
 * Liga a máquina pura do jogador (`lib/minijogos/jogador`) ao relógio e à aba.
 * Começa assim que monta. O laço só escreve no DOM por `desenhar`; o React
 * renderiza quando a fase, a série, a repetição ou o segundo exibido mudam.
 * A aba oculta pausa sozinha (MIN-A07) e espera "Continuar".
 */
export function useJogador({ config, intervalo, desenhar, aoConcluir }: Opcoes) {
  const estadoRef = useRef<EstadoDoJogador>({ tag: 'pronto' });
  const desenharRef = useRef(desenhar);
  const aoConcluirRef = useRef(aoConcluir);
  const [exibicao, setExibicao] = useState<Exibicao | null>(null);

  useEffect(() => {
    desenharRef.current = desenhar;
    aoConcluirRef.current = aoConcluir;
  });

  const { series, repeticoes, ida, volta, descanso } = config;

  const sincronizar = useCallback(() => {
    const estado = estadoRef.current;
    const momento = momentoAtual(estado);
    if (momento && estado.tag !== 'abandonado') {
      const total = CONTAGEM_INICIAL + duracaoDaExecucao({ series, repeticoes, ida, volta, descanso });
      const feito = estado.tag === 'concluido' ? total : 'decorrido' in estado ? estado.decorrido : 0;
      desenharRef.current(momento, Math.min(1, feito / total));
    }
    const nova = exibicaoDe(estado);
    setExibicao((atual) => (mesmaExibicao(atual, nova) ? atual : nova));
  }, [series, repeticoes, ida, volta, descanso]);

  const despachar = useCallback(
    (acao: Acao) => {
      const antes = estadoRef.current;
      const depois = reduzir(antes, acao);
      estadoRef.current = depois;
      sincronizar();
      if (antes.tag !== 'concluido' && depois.tag === 'concluido') aoConcluirRef.current();
    },
    [sincronizar],
  );

  useEffect(() => {
    const configAtual = { series, repeticoes, ida, volta, descanso };
    estadoRef.current = { tag: 'pronto' };
    despachar({ tipo: 'iniciar', config: configAtual, agora: performance.now() });

    let quadro = 0;
    let temporizador = 0;
    const tique = () => despachar({ tipo: 'tique', agora: performance.now() });
    if (intervalo === 'quadro') {
      const laco = () => {
        tique();
        if (estadoRef.current.tag === 'rodando' || estadoRef.current.tag === 'pausado') quadro = requestAnimationFrame(laco);
      };
      quadro = requestAnimationFrame(laco);
    } else {
      temporizador = window.setInterval(tique, intervalo);
    }

    const aoMudarVisibilidade = () => {
      if (document.hidden) despachar({ tipo: 'abaOculta', agora: performance.now() });
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    return () => {
      cancelAnimationFrame(quadro);
      window.clearInterval(temporizador);
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    };
  }, [series, repeticoes, ida, volta, descanso, intervalo, despachar]);

  return {
    exibicao,
    pausar: () => despachar({ tipo: 'pausar', agora: performance.now() }),
    retomar: () => despachar({ tipo: 'retomar', agora: performance.now() }),
    sair: () => despachar({ tipo: 'sair' }),
  };
}
