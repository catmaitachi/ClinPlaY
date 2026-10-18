import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './Dialogo.module.css';

type DialogoProps = {
  aberto: boolean;
  titulo: string;
  aoFechar: () => void;
  /** `largo` cabe um formulário e uma prévia lado a lado. */
  largura?: 'estreito' | 'largo';
  children: ReactNode;
};

/**
 * O rodapé de toda janela: as ações à direita, "Cancelar" (link) antes e a
 * confirmação (tecla) por último, no canto, onde o olho termina a leitura.
 */
export function AcoesDoDialogo({ children }: { children: ReactNode }) {
  return <div className={styles.acoes}>{children}</div>;
}

/**
 * A janela que desce do topo: o `<dialog>` nativo em modo modal, que já prende o
 * foco, fecha com Esc e devolve o foco a quem abriu. Fecha também tocando fora.
 * O conteúdo só existe aberto, então todo formulário dentro dele começa limpo.
 */
export function Dialogo({ aberto, titulo, aoFechar, largura = 'estreito', children }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className={styles.dialogo}
      data-largura={largura}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      // O clique no próprio <dialog> (e não num filho) é o clique no fundo escurecido.
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      {aberto && (
        <div className={styles.miolo}>
          <header className={styles.cabeca}>
            <h2 id={idTitulo} className={styles.titulo}>
              {titulo}
            </h2>
            <button type="button" className={styles.fechar} onClick={aoFechar} aria-label="Fechar">
              <Simbolo nome="close" tamanho={1.2} />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}
