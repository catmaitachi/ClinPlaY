import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import type { MinijogoId } from '../../catalogo';
import { Jogador } from '../Jogador/Jogador';

type PreviaProps = {
  minijogo: MinijogoId;
  config: ConfiguracaoDeTempos;
  acoes?: AcoesDoExercicio;
  aoFechar: () => void;
};

/**
 * Prévia do minijogo com os tempos escolhidos (spec/modulos/minijogos.md,
 * "Prévia"): o mesmo jogador, sem registrar nada. Este arquivo não importa a
 * API de propósito (MIN-A10).
 */
export function Previa({ minijogo, config, acoes, aoFechar }: PreviaProps) {
  return <Jogador minijogo={minijogo} config={config} acoes={acoes} modo="previa" aoConcluir={aoFechar} aoSair={aoFechar} />;
}
