import { useId } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { porPeriodo } from '../../livres';
import type { HorarioLivre } from '../../types';
import styles from './HorariosDoDia.module.css';

type Props = {
  horarios: readonly HorarioLivre[];
  /** O `quando` escolhido, ou nulo. */
  escolhido: string | null;
  aoEscolher: (quando: string) => void;
};

/**
 * Os horários livres do dia escolhido (RF30), em fichas, por período: manhã, tarde e
 * noite. Agrupar é o que impede o dia de virar uma parede de vinte botões iguais.
 *
 * São `<input type="radio">` de verdade, escondidos com `.sr-only`, como as fichas de
 * perfil do cadastro: setas do teclado andam entre os horários, e cada período é um
 * `fieldset` com o nome dele como legenda. A escolhida se pinta e ganha a marca de
 * conferido: duas pistas, nunca só a cor.
 */
export function HorariosDoDia({ horarios, escolhido, aoEscolher }: Props) {
  const nome = useId();

  return (
    <div className={styles.periodos}>
      {porPeriodo(horarios).map((p) => (
        <fieldset key={p.chave} className={styles.periodo}>
          <legend className={styles.legenda}>{p.rotulo}</legend>
          <div className={styles.fichas}>
            {p.horarios.map((h) => {
              const marcado = h.quando === escolhido;
              return (
                <label key={h.quando} className={styles.ficha} data-escolhida={marcado || undefined}>
                  <input
                    type="radio"
                    className="sr-only"
                    name={nome}
                    value={h.quando}
                    checked={marcado}
                    onChange={() => aoEscolher(h.quando)}
                  />
                  {marcado && <Simbolo nome="check" tamanho={1} className={styles.check} />}
                  {h.quando.slice(11, 16)}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
