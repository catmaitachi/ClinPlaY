import { useId, useRef, useState, type ReactNode } from 'react';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';
import { useArranjo } from './useArranjo';
import styles from './BarraDaAba.module.css';

type Props = {
  /** O nome da aba: o h1 da primeira linha, com as letras subindo ao abrir. */
  titulo: string;
  /** Ao lado do nome, o estado do que se vê (o mês "Aberto" dos Pagamentos): lê-se, não se toca. */
  etiqueta?: ReactNode;
  /** O primeiro módulo do console: onde a aba está olhando (Meus ou Da equipe, o mês). */
  contexto?: ReactNode;
  busca?: { rotulo: string; placeholder: string; valor: string; aoMudar: (valor: string) => void };
  /** Os filtros ficam recolhidos atrás de um botão; `ativos` conta quantos estão valendo. */
  filtros?: { ativos: number; conteudo: ReactNode; aoLimpar: () => void; resumo?: string };
  /** As ações da aba, como "Novo" e "Convidar", à direita (ou antes do período). */
  children?: ReactNode;
  /** A ponta direita do console nas telas que se leem por mês: o `SeletorDeMes`. */
  periodo?: ReactNode;
};

/** O que a consulta ganha ao filtrar: a contagem no botão e o "Limpar filtros" (5rem). */
const RESERVA_DO_FILTRO = 80;

/**
 * O painel de controle de uma aba do painel do profissional. Duas linhas: o nome da
 * aba (com a etiqueta e o mostrador do filtro) e, embaixo, o console,
 * uma placa com até quatro módulos na ordem fixa (contexto, consulta, ações,
 * período) separados por divisórias. Os filtros abertos descem
 * como uma gaveta dentro da mesma placa. O console nunca quebra linha por acaso:
 * `useArranjo` escolhe um dos três desenhos e, antes de sair da linha, encolhe
 * "Filtros" e as ações para só o ícone (`arranjo.ts`).
 */
export function BarraDaAba({ titulo, etiqueta, contexto, busca, filtros, children, periodo }: Props) {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const placa = useRef<HTMLDivElement>(null);
  const ativos = filtros?.ativos ?? 0;
  const temConsulta = Boolean(busca || filtros);
  const { arranjo, compacto } = useArranjo(placa, filtros && ativos === 0 ? RESERVA_DO_FILTRO : 0);

  return (
    <header className={styles.barra}>
      <div className={styles.cabeca}>
        <div className={styles.nome}>
          <h1 className={styles.titulo}>
            <TextoFlutuante partes={[titulo]} aoMontar />
          </h1>
          {etiqueta}
        </div>
        {/* O que sobrou com os filtros, como um mostrador ao lado do nome: fora do console,
            para a resposta aparecer sem mexer no arranjo dele. */}
        {filtros?.resumo && (
          <span className={styles.resumo} aria-live="polite">
            {filtros.resumo}
          </span>
        )}
      </div>

      {(contexto || temConsulta || children || periodo) && (
        <div ref={placa} className={styles.console} data-arranjo={arranjo} data-compacto={compacto}>
          {contexto && (
            <div className={styles.modulo} data-modulo="contexto">
              {contexto}
            </div>
          )}
          {temConsulta && (
            <div className={styles.modulo} data-modulo="consulta">
              {busca && <CampoDeBusca rotulo={busca.rotulo} placeholder={busca.placeholder} valor={busca.valor} aoMudar={busca.aoMudar} className={styles.busca} />}
              {filtros && (
                <button
                  type="button"
                  className={styles.filtrar}
                  aria-expanded={aberto}
                  aria-controls={idPainel}
                  data-ativo={ativos > 0 || undefined}
                  data-dica="Filtros"
                  onClick={() => setAberto((v) => !v)}
                >
                  <Simbolo nome="tune" tamanho={1.15} />
                  <span className={styles.rotulo} data-rotulo>
                    Filtros
                  </span>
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
            </div>
          )}
          {children && (
            <div className={styles.modulo} data-modulo="acoes">
              {children}
            </div>
          )}
          {periodo && (
            <div className={styles.modulo} data-modulo="periodo">
              {periodo}
            </div>
          )}
          {filtros && (
            // A gaveta desliza de 0fr a 1fr; fechada, fica inerte (fora do foco e do leitor de tela).
            <div id={idPainel} className={styles.gaveta} data-aberta={aberto || undefined} inert={!aberto}>
              <div className={styles.recorte}>
                <div className={styles.painel}>{filtros.conteudo}</div>
              </div>
            </div>
          )}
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
