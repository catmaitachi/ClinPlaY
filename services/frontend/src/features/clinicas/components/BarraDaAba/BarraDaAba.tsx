import { useId, useState, type ReactNode } from 'react';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './BarraDaAba.module.css';

type Props = {
  /** O nome da aba: vira o h1, só para o leitor de tela (o menu já mostra onde se está). */
  titulo: string;
  busca?: { rotulo: string; placeholder: string; valor: string; aoMudar: (valor: string) => void };
  /** Os filtros ficam recolhidos atrás de um botão; `ativos` conta quantos estão valendo. */
  filtros?: { ativos: number; conteudo: ReactNode; aoLimpar: () => void };
  /** O que vai à direita da faixa: ações da aba, como "Editar". */
  children?: ReactNode;
};

/**
 * O painel de controle de uma aba do painel do profissional: a primeira linha de
 * toda aba, sempre na mesma ordem, busca e depois filtro, com as ações da aba à
 * direita. Sem título visível: quem diz em que aba se está é o menu lateral.
 */
export function BarraDaAba({ titulo, busca, filtros, children }: Props) {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const ativos = filtros?.ativos ?? 0;

  return (
    <header className={styles.barra}>
      <h1 className="sr-only">{titulo}</h1>
      {(busca || filtros || children) && (
        <div className={styles.linha}>
          {busca && <CampoDeBusca rotulo={busca.rotulo} placeholder={busca.placeholder} valor={busca.valor} aoMudar={busca.aoMudar} className={styles.busca} />}
          {filtros && (
            <button
              type="button"
              className={styles.filtrar}
              aria-expanded={aberto}
              aria-controls={idPainel}
              data-ativo={ativos > 0 || undefined}
              onClick={() => setAberto((v) => !v)}
            >
              <Simbolo nome="tune" tamanho={1.15} />
              <span className={styles.rotulo}>Filtros</span>
              {ativos > 0 && (
                <span className={styles.ativos}>
                  {ativos}
                  <span className="sr-only"> {ativos === 1 ? 'ativo' : 'ativos'}</span>
                </span>
              )}
              <Simbolo nome="expand_more" tamanho={1.1} className={styles.seta} />
            </button>
          )}
          {children && <div className={styles.acoes}>{children}</div>}
        </div>
      )}
      {filtros && (
        <div id={idPainel} className={styles.painel} hidden={!aberto}>
          {filtros.conteudo}
          {ativos > 0 && (
            <button type="button" className={styles.limpar} onClick={filtros.aoLimpar}>
              Limpar filtros
            </button>
          )}
        </div>
      )}
    </header>
  );
}

type Opcao<T extends string> = { id: T; nome: string; n?: number };

/** Uma linha de filtro: a legenda e as opções em pílulas (rádio), com a contagem quando ajuda. */
export function GrupoDeFiltro<T extends string>(props: { legenda: string; opcoes: ReadonlyArray<Opcao<T>>; valor: T; aoMudar: (v: T) => void }) {
  const grupo = useId();
  return (
    <fieldset className={styles.grupo}>
      <legend className={styles.legenda}>{props.legenda}</legend>
      <div className={styles.pilulas}>
        {props.opcoes.map((o) => (
          <label key={o.id} className={styles.pilula} data-ativa={props.valor === o.id || undefined}>
            <input type="radio" className="sr-only" name={grupo} checked={props.valor === o.id} onChange={() => props.aoMudar(o.id)} />
            {o.nome}
            {o.n !== undefined && <span className={styles.numero}>{o.n}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
