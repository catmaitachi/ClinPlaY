import { useRef, type CSSProperties } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import type { AcoesDoExercicio, ConfiguracaoDeTempos, Momento } from '../../../../lib/minijogos/roteiro';
import { escalaDaBolha, modoDeApresentacao, posicaoDoDash, rotuloDaFase } from '../../apresentacao';
import type { MinijogoId } from '../../catalogo';
import { useJogador } from '../../hooks/useJogador';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';
import { Bolha } from '../Bolha/Bolha';
import { Dash } from '../Dash/Dash';
import styles from './Jogador.module.css';

export type JogadorProps = {
  minijogo: MinijogoId;
  config: ConfiguracaoDeTempos;
  /** O que a tela diz na ida e na volta; sem nomes, "Ida" e "Volta". */
  acoes?: AcoesDoExercicio;
  aoConcluir: () => void;
  aoSair: () => void;
  /** A prévia não registra nada (MIN-A10); a diferença fica com quem chama. */
  modo: 'execucao' | 'previa';
};

/**
 * O minijogo em execução: o desenho (Bolha ou Dash), a fase e a contagem em
 * texto, a barra da execução inteira e dois controles, pausar e sair. Começa ao
 * montar. Com menos movimento pedido, o desenho sai e fica só o texto, com os
 * mesmos tempos (MIN-A09).
 */
export function Jogador({ minijogo, config, acoes, aoConcluir, aoSair, modo }: JogadorProps) {
  const movimentoReduzido = useMovimentoReduzido();
  const apresentacao = modoDeApresentacao(movimentoReduzido);
  const desenhoRef = useRef<HTMLDivElement>(null);
  const barraRef = useRef<HTMLDivElement>(null);

  const desenhar = (momento: Momento, fracaoFeita: number) => {
    barraRef.current?.style.setProperty('--feito', String(fracaoFeita));
    const alvo = desenhoRef.current;
    if (!alvo) return;
    if (minijogo === 'BOLHA') alvo.style.setProperty('--escala', String(escalaDaBolha(momento)));
    else alvo.style.setProperty('--posicao', String(posicaoDoDash(momento)));
  };

  const { exibicao, pausar, retomar, sair } = useJogador({
    config,
    intervalo: apresentacao.intervaloDeAtualizacaoMs,
    desenhar,
    aoConcluir,
  });

  const pausado = exibicao?.tag === 'pausado';
  const fase = exibicao?.fase ?? 'contagem';
  const naRepeticao = fase === 'ida' || fase === 'volta';

  return (
    <section className={styles.jogador} aria-label={modo === 'previa' ? 'Prévia do minijogo' : 'Exercício em andamento'}>
      {apresentacao.modo === 'animado' && (
        <div className={styles.palco}>
          {minijogo === 'BOLHA' ? <Bolha ref={desenhoRef} /> : <Dash ref={desenhoRef} />}
        </div>
      )}

      <div className={styles.leitura} data-modo={apresentacao.modo}>
        <p className={styles.fase} data-fase={fase}>
          {pausado ? 'Pausado' : rotuloDaFase(fase, acoes)}
        </p>
        {fase !== 'concluida' && (
          <p className={styles.contagem} aria-hidden="true">
            {exibicao?.segundos ?? ''}
          </p>
        )}
        <p className={styles.posicao}>
          Série {exibicao?.serie ?? 1} de {config.series}
          {naRepeticao && (
            <>
              <span className={styles.separador} aria-hidden="true" />
              Repetição {exibicao?.repeticao} de {config.repeticoes}
            </>
          )}
        </p>
      </div>

      {/* Anúncio só quando muda a fase ou a série, nunca a cada segundo. */}
      <p className="sr-only" aria-live="polite">
        {pausado ? 'Pausado' : `${rotuloDaFase(fase, acoes)}, série ${exibicao?.serie ?? 1}`}
      </p>

      <div
        ref={barraRef}
        className={styles.barra}
        style={{ '--feito': 0 } as CSSProperties}
        role="presentation"
      >
        <span className={styles.preenchimento} />
      </div>

      <div className={styles.controles}>
        {fase !== 'concluida' && (
          <Button type="button" variant="secondary" inline onClick={pausado ? retomar : pausar}>
            {pausado ? 'Continuar' : 'Pausar'}
          </Button>
        )}
        <Button
          type="button"
          variant="link"
          inline
          onClick={() => {
            sair();
            aoSair();
          }}
        >
          Sair
        </Button>
      </div>
    </section>
  );
}
