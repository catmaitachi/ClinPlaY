import type { ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import type { MinijogoId } from '../../catalogo';
import { Jogador } from '../Jogador/Jogador';

type PreviaProps = {
  minijogo: MinijogoId;
  config: ConfiguracaoDeTempos;
  aoFechar: () => void;
};

/**
 * Prévia do minijogo com os tempos escolhidos (spec/modulos/minijogos.md,
 * "Prévia"): o mesmo jogador, sem registrar nada. Este arquivo não importa a
 * API de propósito (MIN-A10).
 */
export function Previa({ minijogo, config, aoFechar }: PreviaProps) {
  return <Jogador minijogo={minijogo} config={config} modo="previa" aoConcluir={aoFechar} aoSair={aoFechar} />;
}
