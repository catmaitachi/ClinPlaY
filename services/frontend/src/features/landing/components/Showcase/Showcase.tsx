import { Tag } from '../../../../components/ui/Tag/Tag';
import { CheckCircleIcon } from '../../../../components/ui/icons';
import { useRevelarAoEntrar } from '../../../../hooks/useRevelarAoEntrar';
import type { Showcase as DadosShowcase } from '../../content';
import { MediaFrame } from '../MediaFrame';
import styles from './Showcase.module.css';

type ShowcaseProps = {
  dados: DadosShowcase;
  /** Índice na lista: os índices PARES invertem o lado da mídia. */
  indice: number;
};

/**
 * Bloco de uma funcionalidade: texto de um lado, tela do outro.
 *
 * O lado alterna por índice, e a inversão é feita em CSS (`order`), não na
 * ordem do JSX. A diferença importa: no mobile e no leitor de tela a sequência
 * continua sendo sempre título → texto → tela, que é a ordem em que a
 * informação faz sentido.
 */
export function Showcase({ dados, indice }: ShowcaseProps) {
  const { ref, visivel } = useRevelarAoEntrar<HTMLDivElement>();
  const Icone = dados.icone;
  /* Par, não ímpar: a seção abre com a tela à ESQUERDA e o texto à direita, e
     alterna a partir daí. Depois que a ordem dos showcases mudou, começar pelo
     texto deixava o bloco colado no cabeçalho da seção, que já é texto. */
  const invertido = indice % 2 === 0;
  const idTitulo = `showcase-${dados.id}`;

  return (
    <section
      ref={ref}
      className={[styles.secao, invertido && styles.invertido].filter(Boolean).join(' ')}
      data-revelar={visivel}
      aria-labelledby={idTitulo}
    >
      <div className={styles.texto}>
        <div className={styles.etiqueta}>
          <span className={styles.icone} aria-hidden="true">
            <Icone size={20} />
          </span>
          <Tag>{dados.etiqueta}</Tag>
        </div>

        <h3 id={idTitulo} className={styles.titulo}>
          {dados.titulo}
        </h3>
        <p className={styles.descricao}>{dados.texto}</p>

        <ul className={styles.itens}>
          {dados.itens.map((item) => (
            <li key={item} className={styles.item}>
              <CheckCircleIcon size={19} aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <MediaFrame
        src={dados.midia}
        alt={dados.midiaAlt}
        mock={dados.mock}
        className={styles.midia}
      />
    </section>
  );
}
