import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './Dialogo.module.css';

type DialogoProps = {
  aberto: boolean;
  titulo: string;
  aoFechar: () => void;
  /** `largo` cabe um formulário e uma prévia lado a lado. */
  largura?: 'estreito' | 'largo';
  /** Um espaço fora do painel, à direita, para o que acompanha o formulário (`NoLadoDoDialogo`). */
  comLado?: boolean;
  /** Sem painel: o conteúdo solto no meio da tela (a prévia só do celular), e a cabeça vira uma pílula em cima dele. */
  semPainel?: boolean;
  children: ReactNode;
};

/** O espaço ao lado do painel, quando a janela tem um. */
const LadoDoDialogo = createContext<HTMLElement | null>(null);

/**
 * Leva o conteúdo para fora do painel, à direita dele (a prévia no celular dos
 * formulários de exercício): o painel fica todo para o formulário e o que vai ao
 * lado não rola com ele. Numa janela sem lado, fica onde está.
 */
export function NoLadoDoDialogo({ children }: { children: ReactNode }) {
  const alvo = useContext(LadoDoDialogo);
  return alvo ? createPortal(children, alvo) : children;
}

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
 * Com `comLado`, há um espaço fora do painel, à direita: largo, a janela some e
 * sobram o painel (que rola sozinho) e o lado, parado; estreito, o lado desce
 * para depois do formulário, dentro da janela.
 */
export function Dialogo({ aberto, titulo, aoFechar, largura = 'estreito', comLado = false, semPainel = false, children }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const [lado, setLado] = useState<HTMLDivElement | null>(null);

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
      data-com-lado={comLado || undefined}
      data-sem-painel={semPainel || undefined}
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
        <LadoDoDialogo.Provider value={comLado ? lado : null}>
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
          {comLado && <div ref={setLado} className={styles.lado} />}
        </LadoDoDialogo.Provider>
      )}
    </dialog>
  );
}
