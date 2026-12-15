import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from './MoldeDoDetalhe.module.css';

/**
 * O molde das telas de detalhe do painel (paciente, profissional e a clínica; o
 * exercício usa a cabeça e o `MoldeDoExercicio`), na mesma língua do quadro do
 * acompanhamento e do exercício: a cabeça com a identidade e as ações em
 * pílulas; embaixo, um quadro de fio fino com o conteúdo à esquerda e, depois de
 * um fio, a ficha à direita. Cada parte abre com um ícone e uma palavra, e toda
 * lista e a ficha são linhas separadas por fio. Estreito, a ficha desce para
 * depois do conteúdo.
 */

export function Voltar({ para, children }: { para: string; children: ReactNode }) {
  return (
    <ButtonLink to={para} variant="link" inline className={styles.voltar}>
      <ArrowLeftIcon size={16} aria-hidden="true" />
      {children}
    </ButtonLink>
  );
}

type CabecaProps = {
  /** A foto, as iniciais ou um ícone; ausente, o título começa na margem. */
  retrato?: ReactNode;
  apagado?: boolean;
  titulo: string;
  chips?: ReactNode;
  acoes?: ReactNode;
};

export function CabecaDoDetalhe({ retrato, apagado, titulo, chips, acoes }: CabecaProps) {
  return (
    <header className={styles.cabeca}>
      {retrato && (
        <span className={styles.retrato} data-apagado={apagado || undefined} aria-hidden="true">
          {retrato}
        </span>
      )}
      <div className={styles.identidade}>
        <h1 className={styles.titulo}>{titulo}</h1>
        {chips && <div className={styles.chips}>{chips}</div>}
      </div>
      {acoes && <div className={styles.acoes}>{acoes}</div>}
    </header>
  );
}

export function Chip({ tom, children }: { tom?: 'ok' | 'aviso'; children: ReactNode }) {
  return (
    <span className={styles.chip} data-tom={tom}>
      {children}
    </span>
  );
}

/** O quadro: o conteúdo à esquerda e, depois de um fio, a ficha à direita. */
export function DuasColunas({ lado, children }: { lado: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.corpo}>
      <div className={styles.grade}>
        <div className={styles.principal}>{children}</div>
        <aside className={styles.lado}>{lado}</aside>
      </div>
    </div>
  );
}

/** O título de uma parte: o ícone na cor da marca e uma palavra. */
function Titulo({ id, icone, children }: { id: string; icone: NomeSimbolo; children: ReactNode }) {
  return (
    <h2 id={id} className={styles.subtitulo}>
      <Simbolo nome={icone} tamanho={1.15} className={styles.iconeDoTitulo} />
      {children}
    </h2>
  );
}

/** Uma parte do conteúdo, com o título dela; a seguinte abre com um fio. */
export function Bloco({ id, icone, titulo, children }: { id: string; icone: NomeSimbolo; titulo: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.bloco} aria-labelledby={id}>
      <Titulo id={id} icone={icone}>
        {titulo}
      </Titulo>
      {children}
    </section>
  );
}

/** A ficha da lateral: uma linha por dado, separadas por fio, o rótulo em cima e o valor embaixo. */
export function Ficha({ titulo, icone, itens }: { titulo: string; icone: NomeSimbolo; itens: Array<{ rotulo: string; valor: ReactNode }> }) {
  const id = `ficha-${titulo.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <section className={styles.ficha} aria-labelledby={id}>
      <Titulo id={id} icone={icone}>
        {titulo}
      </Titulo>
      <dl>
        {itens.map((i) => (
          <div key={i.rotulo}>
            <dt>{i.rotulo}</dt>
            <dd>{i.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---- O bento (21/10/2026): toda tela de detalhe do painel, e o acompanhamento,
   em células de tamanhos diferentes conforme o peso de cada parte. Quem decide o
   arranjo é a página, por `grid-template-areas` nas consultas de contêiner
   `bento` a partir de 30rem; a célula só diz a área dela, que vale dessa largura
   em diante (antes, uma coluna na ordem do DOM). ---- */

/** A grade do bento. `className` traz as áreas da página; sem ela, as células ficam em pilha. */
export function Bento({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={styles.bento}>
      <div className={`${styles.celulas} ${className ?? ''}`} data-arranjo={className ? '' : undefined}>
        {children}
      </div>
    </div>
  );
}

type CelulaProps = {
  /** O nome da área no `grid-template-areas` da página. */
  area: string;
  /** Sem título, quem está dentro traz o próprio (a dificuldade, as instruções). */
  id?: string;
  icone?: NomeSimbolo;
  titulo?: ReactNode;
  /** O que fica à direita do título: uma contagem, uma nota curta, uma pílula. */
  nota?: ReactNode;
  /** A célula do número que importa na tela: fundo verde-claro, uma por página. */
  destaque?: boolean;
  /**
   * `superficie` (o padrão) é a célula branca de leitura. `fundo` é a mesma célula
   * no fundo da página, para o que tem peça em relevo dentro (o neumorfismo só
   * funciona sobre `--cp-bg`). `solta` só põe no lugar: para um bloco que já é
   * cartão (o pagamento, a resposta à proposta), sem caixa dentro de caixa.
   */
  material?: 'superficie' | 'fundo' | 'solta';
  children: ReactNode;
};

/** Uma célula do bento. Ela só se lê e fica parada no hover; o que leva a algum lugar está dentro dela. */
export function Celula({ area, id, icone, titulo, nota, destaque, material = 'superficie', children }: CelulaProps) {
  const comTitulo = id && icone && titulo;
  return (
    <section
      className={styles.celula}
      style={{ '--area': area } as CSSProperties}
      data-destaque={destaque || undefined}
      data-material={material}
      aria-labelledby={comTitulo ? id : undefined}
    >
      {comTitulo && (
        <div className={styles.cabecaDaCelula}>
          <Titulo id={id} icone={icone}>
            {titulo}
          </Titulo>
          {nota && <span className={styles.nota}>{nota}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

type NumeroGrandeProps = { icone: NomeSimbolo; rotulo: string; valor: ReactNode; detalhe?: ReactNode };

/**
 * O número de uma célula só dele: o ícone e o que ele conta em cima, o valor grande
 * e o detalhe embaixo. A célula se divide entre os dois, para nada ficar solto.
 */
export function NumeroGrande({ icone, rotulo, valor, detalhe }: NumeroGrandeProps) {
  return (
    <div className={styles.numeroGrande}>
      <span className={styles.numeroGrandeCabeca}>
        <span className={styles.numeroIcone} aria-hidden="true">
          <Simbolo nome={icone} tamanho={1.05} />
        </span>
        {rotulo}
      </span>
      <span className={styles.numeroGrandeValor}>{valor}</span>
      {detalhe && <span className={styles.numeroGrandeDetalhe}>{detalhe}</span>}
    </div>
  );
}

export type Numero = { rotulo: string; valor: ReactNode; icone: NomeSimbolo; detalhe?: string | null; para?: string };

/**
 * Números numa célula, numa matriz dois a dois dividida por fios em cruz, de borda a
 * borda: o ícone na linha do nome em cima, o número grande e o detalhe embaixo. Sem
 * caixa em volta de cada um (caixa dentro de caixa pesa). Os que levam a uma aba
 * ganham o realce que desliza; os outros ficam parados no hover.
 */
export function Numeros({ itens }: { itens: Numero[] }) {
  // Só o número que é link acende: realce em número que não leva a nada promete um clique (o "Andamento").
  const realce = useRealceDeslizante<HTMLUListElement>(`a.${styles.numero}`);
  return (
    <ul ref={realce.ref} className={`${styles.numeros} ${realce.classe}`}>
      {itens.map((n) => {
        const conteudo = (
          <>
            <span className={styles.numeroCabeca}>
              <span className={styles.numeroIcone} aria-hidden="true">
                <Simbolo nome={n.icone} tamanho={1.05} />
              </span>
              {n.rotulo}
            </span>
            <span className={styles.numeroValor}>{n.valor}</span>
            {n.detalhe && <span className={styles.numeroDetalhe}>{n.detalhe}</span>}
          </>
        );
        return (
          <li key={n.rotulo}>
            {n.para ? (
              <Link to={n.para} className={styles.numero}>
                {conteudo}
              </Link>
            ) : (
              <div className={styles.numero}>{conteudo}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** O lugar de um conteúdo que ainda vem, na altura dele, para nada saltar quando chegar. */
export function Reserva({ altura = '10rem', rotulo }: { altura?: string; rotulo: string }) {
  return <div className={styles.reserva} style={{ minHeight: altura }} aria-busy="true" aria-label={rotulo} />;
}
