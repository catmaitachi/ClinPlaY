import { useId } from 'react';
import styles from './Segmentado.module.css';

type Opcao<T extends string> = { value: T; label: string };

type SegmentadoProps<T extends string> = {
  legenda: string;
  valor: T;
  opcoes: readonly Opcao<T>[];
  onMudar: (valor: T) => void;
  /** Esconde a legenda visualmente quando o contexto já a diz; ela continua para leitor de tela. */
  legendaOculta?: boolean;
  disabled?: boolean;
  /** Na altura de um botão comum (44px no total, trilho incluso), para dividir uma barra com ele. */
  compacto?: boolean;
};

/**
 * Escolha única entre poucas opções, desenhada como trilho (o mesmo poço das abas de
 * papel do cadastro).
 *
 * Por baixo são RÁDIOS nativos, e não botões com `aria-pressed`: rádio já é anunciado
 * como "1 de 3", anda com as setas e participa de formulário sem nenhuma linha de ARIA.
 * O visual é de abas, a semântica é de escolha.
 */
export function Segmentado<T extends string>({
  legenda, valor, opcoes, onMudar, legendaOculta, disabled, compacto,
}: SegmentadoProps<T>) {
  const nome = useId();
  return (
    <fieldset className={styles.grupo} disabled={disabled}>
      <legend className={legendaOculta ? 'sr-only' : styles.legenda}>{legenda}</legend>
      <div className={styles.trilho} data-compacto={compacto || undefined}>
        {opcoes.map((o) => (
          <label key={o.value} className={`${styles.opcao} ${valor === o.value ? styles.ativa : ''}`}>
            <input
              type="radio"
              className="sr-only"
              name={nome}
              value={o.value}
              checked={valor === o.value}
              onChange={() => onMudar(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
