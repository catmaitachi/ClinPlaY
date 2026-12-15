import type { CSSProperties, ReactNode } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hifenizar } from '../../../../lib/hifenizacao';
import type { Showcase as DadosShowcase } from '../../content';
import { DetalhesApp } from '../DetalhesApp/DetalhesApp';
import { JogoIsometria } from '../JogoIsometria/JogoIsometria';
import { MediaFrame } from '../MediaFrame/MediaFrame';
import styles from './Showcase.module.css';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';

type ShowcaseProps = {
  dados: DadosShowcase;
  /** Índice na lista: nos blocos lado a lado, os PARES põem a tela à esquerda. */
  indice: number;
  /** Ação própria da vitrine, abaixo da lista (o compartilhar do paciente). */
  children?: ReactNode;
};

/**
 * Bloco de uma funcionalidade. A composição vem do conteúdo (`arranjo`), para
 * que dois vizinhos nunca repitam o mesmo arranjo, e o aparelho vem da tela: o
 * que o paciente usa aparece num celular, o painel da clínica num notebook. O
 * `jogo` não é mock: é o `JogoIsometria`, que se joga.
 *
 * A inversão de lado é feita em CSS (`order`), não na ordem do JSX: no celular
 * e no leitor de tela a sequência continua título → texto → tela.
 */
export function Showcase({ dados, indice, children }: ShowcaseProps) {
  const idTitulo = `showcase-${dados.id}`;
  const classes = [
    styles.secao,
    styles[dados.arranjo],
    dados.arranjo === 'lado' && indice % 2 === 0 && styles.invertido,
    dados.campo && styles[dados.campo],
  ];

  return (
    <section
      id={dados.id}
      className={classes.filter(Boolean).join(' ')}
      data-cena
      data-flutua
      aria-labelledby={idTitulo}
    >
      <div className={styles.interno}>
        <div className={styles.texto} data-entra="subir">
          <span className={styles.selo}>
            <Simbolo nome={dados.icone} tamanho={1.75} cheio />
          </span>
          <h3 id={idTitulo} className={styles.titulo}>
            <TextoFlutuante partes={[dados.titulo]} />
          </h3>
          <p className={styles.descricao}>{hifenizar(dados.texto)}</p>

          <ul className={styles.itens}>
            {dados.itens.map((item) => (
              <li key={item.texto} className={styles.item}>
                <Simbolo nome={item.icone} />
                {item.texto}
              </li>
            ))}
          </ul>

          {children}
        </div>

        {!dados.mock ? null : dados.mock === 'detalhes' ? (
          <div className={styles.midia} data-entra="subir" style={{ '--ordem': 1 } as CSSProperties}>
            <DetalhesApp />
          </div>
        ) : dados.mock === 'jogo' ? (
          <div className={styles.midia} data-entra="subir" style={{ '--ordem': 1 } as CSSProperties}>
            <JogoIsometria />
          </div>
        ) : (
          <MediaFrame
            entra={dados.mock === 'painel' ? 'tampa' : 'girar'}
            src={dados.midia}
            alt={dados.midiaAlt}
            mock={dados.mock}
            aparelho={dados.mock === 'painel' ? 'notebook' : 'celular'}
            className={styles.midia}
          />
        )}
      </div>
    </section>
  );
}
