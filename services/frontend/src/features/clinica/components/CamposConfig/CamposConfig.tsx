import { TextField } from '../../../../components/ui/TextField/TextField';
import { CAMPOS_CONFIG } from '../../constants';
import type { Config } from '../../types';
import styles from '../../clinica.module.css';

type CamposConfigProps = { valor: Config; onMudar: (config: Config) => void; disabled?: boolean; compacto?: boolean; rotulo?: string };

/**
 * Os seis campos do `ExercicioConfig` do diagrama: o mesmo bloco no padrão do exercício
 * e na customização de cada prescrição, como no backend. A lista e os rótulos moram em
 * `CAMPOS_CONFIG`; aqui só o desenho.
 *
 * Campo apagado vira zero e não vazio: o servidor exige os seis, e zero é "esta ação não
 * se aplica", que é o que a pessoa quis dizer ao apagar um tempo.
 */
export function CamposConfig({ valor, onMudar, disabled, compacto, rotulo }: CamposConfigProps) {
  return (
    <fieldset className={`${compacto ? styles.prescricaoCampos : styles.campos} ${styles.semMoldura}`} disabled={disabled}>
      <legend className="sr-only">{rotulo ?? 'Configuração do exercício'}</legend>
      {CAMPOS_CONFIG.map((c) => (
        <TextField key={c.chave} label={c.rotulo} hint={c.dica} type="number" inputMode={c.tempo ? 'decimal' : 'numeric'}
          min={c.tempo ? 0 : 1} max={c.max} step={c.tempo ? 0.5 : 1} required
          value={valor[c.chave]}
          onChange={(e) => onMudar({ ...valor, [c.chave]: e.target.value === '' ? 0 : Number(e.target.value) })} />
      ))}
    </fieldset>
  );
}
