import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { PlayMark } from '../../../../components/ui/icons';
import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import { duracaoAproximada, resumoDaConfig } from '../../../acompanhamentos/formato';
import { metadadosDe, type MinijogoId } from '../../../minijogo/catalogo';
import { Previa } from '../../../minijogo/components/Previa/Previa';
import styles from './PreviaDoExercicio.module.css';

type Props = {
  minijogo: MinijogoId;
  tempos: ConfiguracaoDeTempos;
  acoes?: AcoesDoExercicio;
  /** `celular`: dentro da moldura do `Celular`, empilhada e sem o poço (a tela já é o fundo). */
  formato?: 'caixa' | 'celular';
  /** Começa rodando: quem abriu já pediu a prévia (a janela do detalhe do acompanhamento). */
  jaRodando?: boolean;
};

/**
 * A caixa de prévia do exercício: o minijogo com os tempos recomendados, como o
 * paciente vai ver, sem registrar nada (spec/modulos/minijogos.md, "Prévia").
 * Parada, ela resume o jogo e a duração; tocada, o jogador roda ali dentro.
 */
export function PreviaDoExercicio({ minijogo, tempos, acoes, formato = 'caixa', jaRodando = false }: Props) {
  const [rodando, setRodando] = useState(jaRodando);
  const jogo = metadadosDe(minijogo);

  return (
    <div className={styles.caixa} data-rodando={rodando || undefined} data-formato={formato}>
      {rodando ? (
        <Previa minijogo={minijogo} config={tempos} acoes={acoes} aoFechar={() => setRodando(false)} />
      ) : (
        <div className={styles.parada}>
          <span className={styles.icone} aria-hidden="true">
            <Simbolo nome="sports_esports" tamanho={1.8} />
          </span>
          <span className={styles.texto}>
            <span className={styles.nome}>{jogo?.nome}</span>
            <span className={styles.detalhe}>
              {resumoDaConfig(tempos)} · {duracaoAproximada(tempos)}
            </span>
            {acoes && (
              <span className={styles.detalhe}>
                {acoes.ida} e {acoes.volta.toLowerCase()}
              </span>
            )}
          </span>
          <Button type="button" variant="primary" size="sm" inline onClick={() => setRodando(true)} className={styles.tecla}>
            <PlayMark size={14} aria-hidden="true" />
            Ver prévia
          </Button>
        </div>
      )}
    </div>
  );
}
