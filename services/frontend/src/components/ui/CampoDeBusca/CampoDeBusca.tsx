import { useId, useRef } from 'react';
import { EcoDoTexto } from '../EcoDoTexto/EcoDoTexto';
import { Simbolo } from '../Simbolo/Simbolo';
import fieldStyles from '../fieldStyles.module.css';
import styles from './CampoDeBusca.module.css';

type CampoDeBuscaProps = {
  /** O nome do campo para o leitor de tela ("Buscar pacientes"); visualmente, o ícone diz. */
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  placeholder?: string;
  className?: string;
};

/**
 * O campo de busca das listas: o poço dos campos, a lupa à esquerda e o "limpar"
 * à direita quando há termo. O rótulo é do leitor de tela; a lupa e o
 * placeholder bastam a quem vê. Esc também limpa (comportamento nativo do
 * `type="search"`).
 */
export function CampoDeBusca({ rotulo, valor, aoMudar, placeholder, className }: CampoDeBuscaProps) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div className={[styles.campo, className].filter(Boolean).join(' ')} role="search">
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <span className={fieldStyles.icon} aria-hidden="true">
        <Simbolo nome="search" tamanho={1.15} />
      </span>
      <input
        id={id}
        ref={campo}
        type="search"
        className={`${fieldStyles.input} ${fieldStyles.comIcone} ${styles.input}`}
        value={valor}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => aoMudar(e.target.value)}
      />
      <EcoDoTexto alvo={campo} valor={valor} />
      {valor && (
        <button type="button" className={styles.limpar} onClick={() => aoMudar('')} aria-label="Limpar a busca">
          <Simbolo nome="close" tamanho={1.05} />
        </button>
      )}
    </div>
  );
}
