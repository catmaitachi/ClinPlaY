import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Segmentado.module.css';

/** `label` pode ser ícone e texto; ícone sozinho leva o nome em `sr-only`. */
type Opcao<T extends string> = { value: T; label: ReactNode };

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
 *
 * A escolhida é uma pílula só, que DESLIZA de uma opção à outra com o quique de
 * desenho animado dos interruptores (passa do ponto e volta). Ela é o `::before`
 * do trilho, posicionado pela opção marcada; ao montar, já nasce no lugar.
 */
export function Segmentado<T extends string>({
  legenda, valor, opcoes, onMudar, legendaOculta, disabled, compacto,
}: SegmentadoProps<T>) {
  const nome = useId();
  const trilho = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);

  // Põe a pílula sob a opção marcada e a reposiciona quando o trilho muda de largura.
  useLayoutEffect(() => {
    const t = trilho.current;
    if (!t) return;
    const posicionar = () => {
      const marcada = t.querySelector<HTMLElement>(`.${styles.ativa}`);
      if (!marcada) return;
      t.style.setProperty('--pilula-x', `${marcada.offsetLeft}px`);
      t.style.setProperty('--pilula-y', `${marcada.offsetTop}px`);
      t.style.setProperty('--pilula-l', `${marcada.offsetWidth}px`);
      t.style.setProperty('--pilula-a', `${marcada.offsetHeight}px`);
    };
    posicionar();
    const observador = new ResizeObserver(posicionar);
    observador.observe(t);
    // Só depois do primeiro lugar a pílula ganha movimento: ao montar, ela não desliza do zero.
    const quadro = requestAnimationFrame(() => setPronto(true));
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [valor]);

  return (
    <fieldset className={styles.grupo} disabled={disabled}>
      <legend className={legendaOculta ? 'sr-only' : styles.legenda}>{legenda}</legend>
      <div ref={trilho} className={styles.trilho} data-compacto={compacto || undefined} data-pronto={pronto || undefined}>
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
