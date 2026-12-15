import { useId, useRef, useState } from 'react';
import { CalendarIcon } from '../icons';
import styles from '../fieldStyles.module.css';
import proprios from './DateField.module.css';

type DateFieldProps = {
  label: string;
  /** Texto auxiliar ao lado do label, como no TextField. */
  hint?: string;
  /** A data em ISO (`2026-10-19`), ou vazio. */
  value: string;
  /** Recebe a data em ISO quando a digitada está completa e existe, e vazio enquanto não. */
  onChange: (iso: string) => void;
  required?: boolean;
  id?: string;
  /** Erro deste campo, logo abaixo dele, como no `CampoNumerico`. */
  erro?: string;
};

/** O navegador abre o calendário de um campo pelo código? (Chrome, Edge, Firefox e Safari recentes.) */
const TEM_CALENDARIO = typeof HTMLInputElement !== 'undefined' && 'showPicker' in HTMLInputElement.prototype;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2026-10-19` vira "19/10/2026"; o que não é ISO vira vazio. */
function paraTexto(iso: string) {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/**
 * A máscara: só dígitos, com as barras postas conforme se digita. A barra entra quando o
 * dígito seguinte chega, e não antes, para o apagar funcionar sem brigar com ela. Colar uma
 * data ISO também vale.
 */
function mascarar(texto: string) {
  const colada = ISO.exec(texto.trim());
  if (colada) return `${colada[3]}/${colada[2]}/${colada[1]}`;
  const d = texto.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** "19/10/2026" vira `2026-10-19`; data incompleta ou que não existe (31/02) vira vazio. */
function paraIso(texto: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return '';
  const [dia, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const existe = data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
  return existe ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

/**
 * Campo de data em dd/mm/aaaa, em qualquer navegador.
 *
 * O `<input type="date">` mostra a data no idioma do NAVEGADOR, e não no da página: num Chrome
 * em inglês, 19 de outubro aparece "10/19/2026", e `lang="pt-BR"` não muda isso. Aqui o campo
 * é texto com máscara, e o calendário continua existindo: o botão abre o seletor nativo de um
 * `type="date"` invisível, ancorado embaixo dele. Sem suporte a `showPicker`, o botão some e
 * o campo digitado basta.
 *
 * Por fora, a data é ISO, como a do `type="date"`: quem usa o campo não muda o formato que
 * manda ao servidor. Data que não existe (31/02/2026) é recusada pela validação do próprio
 * formulário.
 */
export function DateField({ label, hint, value, onChange, required, id, erro }: DateFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const idErro = `${inputId}-erro`;
  const campo = useRef<HTMLInputElement>(null);
  const calendario = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState(() => paraTexto(value));
  const [ultimo, setUltimo] = useState(value);

  /* A data mudou por fora (o formulário foi refeito com outra): o texto acompanha. É ajuste
     no render, e não efeito, para não haver um quadro com o texto velho. */
  if (value !== ultimo) {
    setUltimo(value);
    setTexto(paraTexto(value));
  }

  function mudar(novo: string) {
    const iso = paraIso(novo);
    setTexto(novo);
    setUltimo(iso);
    campo.current?.setCustomValidity(novo.length === 10 && !iso ? 'Esta data não existe.' : '');
    onChange(iso);
  }

  function abrirCalendario() {
    try {
      calendario.current?.showPicker();
    } catch {
      campo.current?.focus();
    }
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label} {hint && <span className={styles.labelHint}>{hint}</span>}
      </label>
      <div className={styles.control}>
        <input id={inputId} ref={campo} className={`${styles.input} ${TEM_CALENDARIO ? styles.hasSuffix : ''}`}
          value={texto} onChange={(e) => mudar(mascarar(e.target.value))} required={required}
          inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" maxLength={10}
          pattern="\d{2}/\d{2}/\d{4}" title="Data no formato dd/mm/aaaa"
          aria-invalid={erro ? true : undefined} aria-describedby={erro ? idErro : undefined} />
        {TEM_CALENDARIO && <>
          <input ref={calendario} type="date" className={`${styles.suffix} ${proprios.nativo}`} tabIndex={-1} aria-hidden
            value={paraIso(texto)} onChange={(e) => mudar(paraTexto(e.target.value))} />
          <button type="button" className={styles.suffix} aria-label={`Escolher ${label.toLowerCase()} no calendário`}
            onClick={abrirCalendario}>
            <CalendarIcon size={20} />
          </button>
        </>}
      </div>
      {erro && <p id={idErro} className={proprios.erro} role="alert">{erro}</p>}
    </div>
  );
}
