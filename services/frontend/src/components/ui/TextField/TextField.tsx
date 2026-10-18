import type { InputHTMLAttributes, ReactNode } from 'react';
import { useId, useRef } from 'react';
import { EcoDoTexto } from '../EcoDoTexto/EcoDoTexto';
import { ChevronDownIcon } from '../icons';
import styles from '../fieldStyles.module.css';

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** Texto auxiliar exibido ao lado do label (ex.: "· selecione ou digite"). */
  hint?: string;
  /** Ícone à esquerda do campo. */
  icon?: ReactNode;
};

/** Tipos em que se digita texto livre: neles as letras sobem ao entrar (`EcoDoTexto`). */
const DIGITAVEIS = new Set([undefined, 'text', 'email', 'search', 'tel', 'url', 'number']);

/** Campo de texto com label, ícone à esquerda e foco em verde ClinPlay. */
export function TextField({ label, hint, icon, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);
  /** Campo com `list` ganha o mesmo chevron do SelectField. */
  const temSugestoes = props.list != null;

  const abrirSugestoes = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    // showPicker() abre o datalist onde há suporte; sem ele, o foco já basta.
    try {
      input.showPicker?.();
    } catch {
      /* alguns navegadores recusam a chamada fora de gesto confiável */
    }
  };

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label} {hint && <span className={styles.labelHint}>{hint}</span>}
      </label>
      <div className={styles.control}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <input id={inputId} ref={inputRef} className={icon ? `${styles.input} ${styles.comIcone}` : styles.input} {...props} />
        {DIGITAVEIS.has(props.type) && <EcoDoTexto alvo={inputRef} valor={props.value} />}
        {temSugestoes && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            className={`${styles.selectArrow} ${styles.selectArrowButton}`}
            onClick={abrirSugestoes}
          >
            <ChevronDownIcon size={20} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </div>
  );
}
