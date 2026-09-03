import type { TipoMock } from '../../content';
import { Mockup } from '../Mockups';
import styles from './MediaFrame.module.css';

type MediaFrameProps = {
  /** GIF/imagem da funcionalidade. Sem ele, a moldura mostra o mock. */
  src?: string;
  alt?: string;
  mock: TipoMock;
  className?: string;
};

/**
 * Moldura das mídias de funcionalidade — o "aparelho" onde o GIF roda.
 *
 * A moldura tem proporção fixa (`aspect-ratio`) tanto com mídia quanto sem:
 * é isso que impede o layout de pular quando o GIF terminar de carregar, o
 * defeito que mais estraga a nota de CLS de uma landing.
 *
 * Sem `src`, o conteúdo é o mock em HTML e a moldura ganha a legenda "exemplo
 * de tela" — ninguém deve confundir ilustração com captura do produto.
 */
export function MediaFrame({ src, alt, mock, className }: MediaFrameProps) {
  const ehMock = !src;

  return (
    <figure className={[styles.envelope, className].filter(Boolean).join(' ')}>
      <div className={styles.frame}>
      {/* Barra superior: dá ao bloco a leitura imediata de "isto é uma tela". */}
      <div className={styles.chrome} aria-hidden="true">
        <span className={styles.pontoVermelho} />
        <span className={styles.pontoAmarelo} />
        <span className={styles.pontoVerde} />
      </div>

      <div className={styles.palco}>
        {src ? (
          <img
            src={src}
            alt={alt ?? ''}
            className={styles.midia}
            /* Fora da primeira dobra: só baixa quando chegar perto da tela.
               `decoding="async"` evita que a decodificação do GIF trave a
               thread principal durante a rolagem. */
            loading="lazy"
            decoding="async"
          />
        ) : (
          /* O mock é decoração: o texto da seção ao lado já diz o mesmo. */
          <div className={styles.mock} aria-hidden="true">
            <Mockup tipo={mock} />
          </div>
        )}
      </div>

      </div>

      {ehMock && <figcaption className={styles.legenda}>Exemplo de tela</figcaption>}
    </figure>
  );
}
