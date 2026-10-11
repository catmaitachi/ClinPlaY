import { DIAS } from '../../constants';
import type { DiaSemana } from '../../types';
import styles from '../../clinica.module.css';

type DiasDaSemanaProps = { legenda: string; valor: DiaSemana[]; onMudar: (dias: DiaSemana[]) => void; disabled?: boolean };

/**
 * Os sete dias como alternâncias (S T Q Q S S D). São CHECKBOXES nativos: o leitor de
 * tela anuncia "Segunda, marcado", e não uma letra solta. A letra é só o desenho; o nome
 * do dia vai no rótulo acessível.
 */
export function DiasDaSemana({ legenda, valor, onMudar, disabled }: DiasDaSemanaProps) {
  function alternar(dia: DiaSemana) {
    onMudar(valor.includes(dia) ? valor.filter((d) => d !== dia) : DIAS.map((d) => d.value).filter((d) => d === dia || valor.includes(d)));
  }
  return (
    <fieldset className={styles.dias} disabled={disabled}>
      <legend>{legenda}</legend>
      <div className={styles.diasLista}>
        {DIAS.map((d) => (
          <label key={d.value} className={styles.dia} title={d.nome}>
            <input type="checkbox" className="sr-only" checked={valor.includes(d.value)} onChange={() => alternar(d.value)} aria-label={d.nome} />
            <span aria-hidden="true">{d.curto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
