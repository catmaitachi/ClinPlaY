import { useEffect, useRef, useState } from 'react';
import { Surface } from '../../../../components/ui/Surface/Surface';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { CheckCircleIcon } from '../../../../components/ui/icons';
import { useRevelarAoEntrar } from '../../../../hooks/useRevelarAoEntrar';
import { PUBLICOS } from '../../content';
import styles from './Audiences.module.css';

/**
 * "Para quem é": paciente, fisioterapeuta e clínica.
 *
 * Os três cartões são iguais em peso de propósito: a plataforma só funciona com
 * os três dentro, e destacar um sugeriria que os outros são acessórios.
 *
 * No mobile a grade vira **carrossel**. Três cartões altos empilhados viram uma
 * coluna que ninguém rola até o fim; lado a lado, com arraste, os três continuam
 * comparáveis. A rolagem é nativa (`scroll-snap`), então o gesto é o do sistema,
 * com a inércia e a barra que o usuário já conhece.
 *
 * O cartão no centro se destaca sozinho, sem depender de `hover`, que não existe
 * no toque: um `IntersectionObserver` marca qual está visível e o CSS cuida do
 * resto. O mesmo observador alimenta os indicadores abaixo, que também navegam.
 */
export function Audiences() {
  const { ref, visivel } = useRevelarAoEntrar<HTMLUListElement>();
  const trilhoRef = useRef<HTMLUListElement | null>(null);
  const [ativo, setAtivo] = useState(0);

  useEffect(() => {
    const trilho = trilhoRef.current;
    if (!trilho || typeof IntersectionObserver === 'undefined') return;

    const cartoes = Array.from(trilho.children);
    const observer = new IntersectionObserver(
      (entradas) => {
        /* O mais visível vence: durante o arraste dois cartões aparecem ao
           mesmo tempo, e sem isso o indicador ficaria piscando entre os dois. */
        const alvo = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!alvo) return;
        setAtivo(cartoes.indexOf(alvo.target));
      },
      { root: trilho, threshold: [0.5, 0.75, 1] },
    );

    cartoes.forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  const irPara = (indice: number) => {
    const cartao = trilhoRef.current?.children[indice];
    cartao?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  return (
    <section id="para-quem" className={styles.secao} aria-labelledby="publicos-titulo">
      <div className={styles.cabecalho}>
        <Tag tone="gold">Para quem é</Tag>
        <h2 id="publicos-titulo" className={styles.titulo}>
          Um lugar só, três formas de usar
        </h2>
      </div>

      <ul
        ref={(el) => {
          ref.current = el;
          trilhoRef.current = el;
        }}
        className={styles.grade}
        data-revelar={visivel}
      >
        {PUBLICOS.map((publico, i) => {
          const Icone = publico.icone;
          return (
            <Surface
              as="li"
              key={publico.id}
              variant="raised"
              padding="lg"
              className={styles.card}
              data-ativo={i === ativo}
              style={{ '--atraso': `${i * 110}ms` } as React.CSSProperties}
            >
              <span className={styles.icone} aria-hidden="true">
                <Icone size={22} />
              </span>

              <h3 className={styles.cardTitulo}>{publico.titulo}</h3>
              <p className={styles.cardTexto}>{publico.texto}</p>

              <ul className={styles.itens}>
                {publico.itens.map((item) => (
                  <li key={item} className={styles.item}>
                    <CheckCircleIcon size={17} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </Surface>
          );
        })}
      </ul>

      {/* Só aparecem enquanto a grade é carrossel (ver o CSS). */}
      <div className={styles.indicadores}>
        {PUBLICOS.map((publico, i) => (
          <button
            key={publico.id}
            type="button"
            className={styles.indicador}
            data-ativo={i === ativo}
            aria-label={`Ver ${publico.titulo}`}
            aria-current={i === ativo}
            onClick={() => irPara(i)}
          />
        ))}
      </div>
    </section>
  );
}
