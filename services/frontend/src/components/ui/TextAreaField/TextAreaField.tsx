import { useId, useRef, type TextareaHTMLAttributes } from 'react';
import { EcoDoTexto } from '../EcoDoTexto/EcoDoTexto';
import fieldStyles from '../fieldStyles.module.css';
import styles from './TextAreaField.module.css';

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
};

/**
 * Campo de texto longo, irmão do `TextField`: mesmo rótulo, mesmo poço, mesmo foco.
 * Nasceu no design system com as observações do tratamento, porque instrução,
 * justificativa e observação vão aparecer em mais telas do que esta.
 */
export function TextAreaField({ label, hint, id, className, ...props }: TextAreaFieldProps) {
  const autoId = useId();
  const campoId = id ?? autoId;
  const campo = useRef<HTMLTextAreaElement>(null);
  return (
    <div className={fieldStyles.field}>
      <label className={fieldStyles.label} htmlFor={campoId}>
        {label} {hint && <span className={fieldStyles.labelHint}>{hint}</span>}
      </label>
      <div className={fieldStyles.control}>
        <textarea id={campoId} ref={campo} className={[styles.textarea, className].filter(Boolean).join(' ')} {...props} />
        <EcoDoTexto alvo={campo} valor={props.value} multilinha />
      </div>
    </div>
  );
}
