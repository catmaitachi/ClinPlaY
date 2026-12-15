import { TextField } from '../../../../components/ui/TextField/TextField';
import { ACOES_PADRAO, LIMITE_DO_NOME_DA_ACAO, type AcoesDoExercicio } from '../../../../lib/minijogos/roteiro';
import styles from './CamposDasAcoes.module.css';

type Props = {
  acoes: AcoesDoExercicio;
  aoMudar: (acoes: AcoesDoExercicio) => void;
  /** Erros do servidor, nos campos `acoes.ida` e `acoes.volta`. */
  erros: Record<string, string>;
};

/**
 * Os nomes das duas metades da repetição, o que a tela do minijogo diz ao
 * paciente: "Contraia" e "Relaxe" no lugar de "Ida" e "Volta". O mesmo par no
 * exercício da biblioteca e na prescrição, que copia o da biblioteca.
 */
export function CamposDasAcoes({ acoes, aoMudar, erros }: Props) {
  return (
    <fieldset className={styles.acoes}>
      <legend className={styles.legenda}>O que a tela diz</legend>
      {(['ida', 'volta'] as const).map((fase) => (
        <div key={fase} className={styles.campo}>
          <TextField
            label={fase === 'ida' ? 'Na ida' : 'Na volta'}
            value={acoes[fase]}
            placeholder={ACOES_PADRAO[fase]}
            maxLength={LIMITE_DO_NOME_DA_ACAO}
            onChange={(e) => aoMudar({ ...acoes, [fase]: e.target.value })}
          />
          {erros[`acoes.${fase}`] && <p className={styles.erro}>{erros[`acoes.${fase}`]}</p>}
        </div>
      ))}
    </fieldset>
  );
}
