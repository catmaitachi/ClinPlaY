import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { TextField } from '../../../../components/ui/TextField/TextField';
import type { Config } from '../../types';
import styles from '../../clinica.module.css';

type CamposConfigProps = { valor: Config; onMudar: (config: Config) => void; disabled?: boolean; compacto?: boolean };

const numero = (texto: string) => (texto.trim() === '' ? null : Math.trunc(Number(texto)));

/**
 * Séries, repetições OU tempo, carga e descanso: o mesmo bloco no padrão do exercício e
 * no ajuste de cada prescrição, como no backend (`ExercicioConfig`).
 *
 * Repetições e tempo são uma escolha, não dois campos: "3 × 12" conta movimentos, "4 ×
 * 30s" segura uma posição. Trocar o modo limpa o outro valor, e é isso que mantém a regra
 * do servidor (exatamente um dos dois) verdadeira sem a pessoa precisar saber dela.
 */
export function CamposConfig({ valor, onMudar, disabled, compacto }: CamposConfigProps) {
  const porTempo = valor.tempoSegundos !== null;
  const mudar = (parcial: Partial<Config>) => onMudar({ ...valor, ...parcial });
  return (
    <div className={compacto ? styles.prescricaoCampos : styles.campos}>
      <TextField label="Séries" type="number" inputMode="numeric" min={1} max={20} step={1} required disabled={disabled}
        value={valor.series} onChange={(e) => mudar({ series: numero(e.target.value) ?? 0 })} />
      <Segmentado legenda="Cada série conta" valor={porTempo ? 'tempo' : 'repeticoes'} disabled={disabled}
        opcoes={[{ value: 'repeticoes', label: 'Repetições' }, { value: 'tempo', label: 'Tempo' }]}
        onMudar={(modo) => mudar(modo === 'tempo'
          ? { tempoSegundos: valor.tempoSegundos ?? 30, repeticoes: null }
          : { repeticoes: valor.repeticoes ?? 10, tempoSegundos: null })} />
      {porTempo
        ? <TextField label="Tempo (segundos)" type="number" inputMode="numeric" min={1} max={3600} step={1} required disabled={disabled}
            value={valor.tempoSegundos ?? ''} onChange={(e) => mudar({ tempoSegundos: numero(e.target.value) })} />
        : <TextField label="Repetições" type="number" inputMode="numeric" min={1} max={200} step={1} required disabled={disabled}
            value={valor.repeticoes ?? ''} onChange={(e) => mudar({ repeticoes: numero(e.target.value) })} />}
      <TextField label="Carga" hint="opcional" maxLength={40} placeholder="Ex: 1 kg, faixa leve" disabled={disabled}
        value={valor.carga ?? ''} onChange={(e) => mudar({ carga: e.target.value || null })} />
      <TextField label="Descanso (segundos)" hint="opcional" type="number" inputMode="numeric" min={0} max={600} step={1} disabled={disabled}
        value={valor.descansoSegundos ?? ''} onChange={(e) => mudar({ descansoSegundos: numero(e.target.value) })} />
    </div>
  );
}
