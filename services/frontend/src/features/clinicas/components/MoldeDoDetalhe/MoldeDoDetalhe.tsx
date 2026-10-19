import type { ReactNode } from 'react';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import styles from './MoldeDoDetalhe.module.css';

/**
 * O molde das telas de detalhe do painel (paciente, profissional, exercício e a
 * clínica), o mesmo dos formulários de exercício: a cabeça com a identidade e as
 * ações em pílulas; embaixo, o conteúdo à esquerda e, à direita, a coluna lateral
 * (a ficha de dados, ou o celular com a prévia). Estreito, a lateral desce para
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

/** O conteúdo à esquerda e a coluna lateral à direita, que gruda ao rolar. */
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

/** Um bloco do conteúdo, com título e fio em cima. */
export function Bloco({ id, titulo, children }: { id: string; titulo: ReactNode; children: ReactNode }) {
  return (
    <section className={styles.bloco} aria-labelledby={id}>
      <h2 id={id} className={styles.subtitulo}>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/** A ficha da coluna lateral: rótulo pequeno em cima, valor embaixo, um por linha. */
export function Ficha({ titulo, itens }: { titulo: string; itens: Array<{ rotulo: string; valor: ReactNode }> }) {
  return (
    <section className={styles.ficha} aria-label={titulo}>
      <h2 className={styles.rotuloDaFicha}>{titulo}</h2>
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
