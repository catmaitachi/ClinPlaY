import type { ReactNode } from 'react';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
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
