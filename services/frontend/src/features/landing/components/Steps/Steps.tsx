import { Surface } from '../../../../components/ui/Surface/Surface';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { useRevelarAoEntrar } from '../../../../hooks/useRevelarAoEntrar';
import { PASSOS } from '../../content';
import styles from './Steps.module.css';

/**
 * "Como funciona" em três passos.
 *
 * Lista ordenada de verdade (`<ol>`): a ordem é o conteúdo aqui, e um leitor de
 * tela precisa anunciar "1 de 3". O número grande na tela é decorativo e fica
 * fora do fluxo de leitura para não virar "zero um" na voz sintetizada.
 */
export function Steps() {
  const { ref, visivel } = useRevelarAoEntrar<HTMLOListElement>();

  return (
    <section id="como-funciona" className={styles.secao} aria-labelledby="passos-titulo">
      <div className={styles.cabecalho}>
        <Tag>Como funciona</Tag>
        <h2 id="passos-titulo" className={styles.titulo}>
          Do vínculo com a clínica ao exercício de hoje
        </h2>
        <p className={styles.subtitulo}>
          Três passos, e o tratamento já está rodando na casa do paciente.
        </p>
      </div>

      <ol ref={ref} className={styles.lista} data-revelar={visivel}>
        {PASSOS.map((passo, i) => (
          <Surface
            as="li"
            key={passo.numero}
            variant="raised"
            padding="lg"
            className={styles.passo}
            /* Escalona a entrada: os cards não aparecem todos no mesmo quadro. */
            style={{ '--atraso': `${i * 110}ms` } as React.CSSProperties}
          >
            <span className={styles.numero} aria-hidden="true">
              {passo.numero}
            </span>
            <h3 className={styles.passoTitulo}>{passo.titulo}</h3>
            <p className={styles.passoTexto}>{passo.texto}</p>
          </Surface>
        ))}
      </ol>
    </section>
  );
}
