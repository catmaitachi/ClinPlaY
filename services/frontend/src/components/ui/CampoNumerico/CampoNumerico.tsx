import type { CSSProperties, InputHTMLAttributes } from 'react';
import { useId } from 'react';
import { lerNumero, numeroParaCampo } from '../../../lib/numero';
import fieldStyles from '../fieldStyles.module.css';
import styles from './CampoNumerico.module.css';

type CampoNumericoProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'prefix'> & {
  label: string;
  /** O texto do campo, como a pessoa digitou: quem lê o número é a tela, com `lerNumero`. */
  valor: string;
  aoMudar: (texto: string) => void;
  /** Antes do número, dentro do campo: "R$". Com ele, o campo arruma os centavos ao sair. */
  prefixo?: string;
  /** Depois do número: "%", "dias", "horas". */
  sufixo?: string;
  /** Erro deste campo, logo abaixo dele, ligado ao input por `aria-describedby`. */
  erro?: string;
  hint?: string;
};

/**
 * Campo de número em português: dinheiro, percentual ou quantidade.
 *
 * Teclado numérico no celular (`inputMode="decimal"`), unidade dentro do campo para o
 * rótulo não precisar repeti-la, e, com prefixo "R$", os centavos arrumados ao sair do
 * campo ("3000" vira "3.000,00"). Aceita vírgula ou ponto como decimal: a pessoa não deveria
 * precisar saber qual o sistema espera. Não usa `type="number"`, que no Chrome recusa a
 * vírgula e some com o que foi digitado.
 *
 * O erro mora no próprio campo, e não num aviso no topo do formulário: é ali que o olho
 * está quando a pessoa corrige.
 */
export function CampoNumerico({ label, valor, aoMudar, prefixo, sufixo, erro, hint, id, onBlur, ...props }: CampoNumericoProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const idErro = `${inputId}-erro`;
  const centavos = prefixo === 'R$';

  return (
    <div className={fieldStyles.field}>
      <label className={fieldStyles.label} htmlFor={inputId}>
        {label} {hint && <span className={fieldStyles.labelHint}>{hint}</span>}
      </label>
      <div
        className={`${fieldStyles.control} ${styles.controle}`}
        style={{ '--sufixo': `${(sufixo?.length ?? 0) + 2}ch`, '--prefixo': `${(prefixo?.length ?? 0) + 1}ch` } as CSSProperties}
      >
        {prefixo && (
          <span className={styles.prefixo} aria-hidden="true">
            {prefixo}
          </span>
        )}
        <input
          id={inputId}
          className={fieldStyles.input}
          data-prefixo={prefixo ? '' : undefined}
          data-sufixo={sufixo ? '' : undefined}
          inputMode="decimal"
          autoComplete="off"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          onBlur={(e) => {
            const n = lerNumero(valor);
            if (n !== null) aoMudar(numeroParaCampo(n, centavos));
            onBlur?.(e);
          }}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          {...props}
        />
        {sufixo && (
          <span className={styles.sufixo} aria-hidden="true">
            {sufixo}
          </span>
        )}
      </div>
      {erro && (
        <p id={idErro} className={styles.erro} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
