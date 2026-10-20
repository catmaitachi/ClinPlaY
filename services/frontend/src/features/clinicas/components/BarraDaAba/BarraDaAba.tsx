import { useId, useState, type ReactNode } from 'react';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';
import styles from './BarraDaAba.module.css';

type Props = {
  /** O nome da aba: o h1, primeira coisa da faixa, com as letras subindo ao abrir. */
  titulo: string;
  busca?: { rotulo: string; placeholder: string; valor: string; aoMudar: (valor: string) => void };
  /** Os filtros ficam recolhidos atrás de um botão; `ativos` conta quantos estão valendo. */
  filtros?: { ativos: number; conteudo: ReactNode; aoLimpar: () => void; resumo?: string };
  /** O que vai à direita da faixa: ações da aba, como "Editar". */
  /** Logo à direita do título, antes da busca: o que qualifica a aba (o mês da Agenda e da Folha). */
  aoLadoDoTitulo?: ReactNode;
  children?: ReactNode;
};

/**
 * O painel de controle de uma aba do painel do profissional: a primeira linha de
 * toda aba, sempre na mesma ordem, o nome da aba, a busca e o filtro, com as
 * ações da aba à direita. O nome entra com o float do título da landing.
 */
export function BarraDaAba({ titulo, busca, filtros, aoLadoDoTitulo, children }: Props) {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const ativos = filtros?.ativos ?? 0;

  return (
    <header className={styles.barra}>
      <div className={styles.linha}>
        <h1 className={styles.titulo}>
          <TextoFlutuante partes={[titulo]} aoMontar />
        </h1>
        {aoLadoDoTitulo}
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
        {filtros && ativos > 0 && (
          <button type="button" className={styles.limpar} onClick={filtros.aoLimpar} aria-label="Limpar filtros" title="Limpar filtros">
            <Simbolo nome="close" tamanho={1.1} />
          </button>
        )}
        {/* O que sobrou com os filtros, logo depois do "Limpar" (um ×, para a busca não perder
            espaço): a resposta ao lado da pergunta. */}
        {filtros?.resumo && (
          <span className={styles.resumo} aria-live="polite">
            {filtros.resumo}
          </span>
        )}
        {children && <div className={styles.acoes}>{children}</div>}
      </div>
      {filtros && (
        <div id={idPainel} className={styles.painel} hidden={!aberto}>
          {filtros.conteudo}
        </div>
      )}
    </header>
  );
}

type Opcao<T extends string> = { id: T; nome: string; n?: number };

/** Uma linha de filtro com controle próprio (um select, por exemplo): o rótulo à esquerda, na mesma coluna dos grupos de pílulas. */
export function LinhaDeFiltro({ rotulo, para, children }: { rotulo: string; para: string; children: ReactNode }) {
  return (
    <div className={styles.grupo}>
      <label htmlFor={para} className={styles.legenda}>
        {rotulo}
      </label>
      {children}
    </div>
  );
}

/** Uma linha de filtro: a legenda à esquerda e as opções em pílulas (rádio) na mesma linha, com a contagem quando ajuda. */
export function GrupoDeFiltro<T extends string>(props: { legenda: string; opcoes: ReadonlyArray<Opcao<T>>; valor: T; aoMudar: (v: T) => void }) {
  const grupo = useId();
  return (
    <div className={styles.grupo} role="radiogroup" aria-labelledby={`${grupo}-legenda`}>
      <span id={`${grupo}-legenda`} className={styles.legenda}>
        {props.legenda}
      </span>
      <div className={styles.pilulas}>
        {props.opcoes.map((o) => (
          <label key={o.id} className={styles.pilula} data-ativa={props.valor === o.id || undefined}>
            <input type="radio" className="sr-only" name={grupo} checked={props.valor === o.id} onChange={() => props.aoMudar(o.id)} />
            {o.nome}
            {o.n !== undefined && <span className={styles.numero}>{o.n}</span>}
          </label>
        ))}
      </div>
    </div>
  );
}
