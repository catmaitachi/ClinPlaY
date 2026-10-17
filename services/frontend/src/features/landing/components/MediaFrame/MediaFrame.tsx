import type { CSSProperties } from 'react';
import type { TipoMock } from '../../content';
import { Celular } from '../Celular/Celular';
import { Mockup } from '../Mockups/Mockups';
import { VideoTela } from './VideoTela';
import styles from './MediaFrame.module.css';

type MediaFrameProps = {
  /** GIF/imagem da funcionalidade. Sem ele, a moldura mostra o mock. */
  src?: string;
  /** Vídeo da tela (MP4 mudo, em laço). Ganha de `src` quando os dois existem. */
  video?: string;
  /** Primeiro quadro do vídeo: segura a tela enquanto ele carrega. */
  poster?: string;
  /** Texto alternativo da imagem, ou a descrição do vídeo. */
  alt?: string;
  mock: TipoMock;
  /** O aparelho em que aquela tela é usada de verdade. */
  aparelho: 'celular' | 'notebook';
  /** Gesto de entrada na coreografia das cenas (ver `useCenas`). */
  entra?: string;
  className?: string;
};

/**
 * Moldura das mídias de funcionalidade: o aparelho onde a tela roda.
 *
 * O aparelho diz a verdade sobre o produto: o paciente usa no celular, a
 * clínica administra no computador. A janela de navegador com semáforos que
 * servia para tudo saiu em 17/10/2026.
 *
 * A tela tem proporção fixa (16:10 no notebook, a do `Celular` no celular), e é
 * ela que impede o layout de pular quando a mídia carrega. A ordem de quem
 * ocupa a tela é vídeo, imagem e, sem nenhum dos dois, o mock. A legenda
 * "Exemplo de tela" que marcava o mock saiu a pedido do dono (17/10/2026).
 */
export function MediaFrame({
  src,
  video,
  poster,
  alt,
  mock,
  aparelho,
  entra,
  className,
}: MediaFrameProps) {
  const conteudo = video ? (
    <VideoTela src={video} poster={poster} descricao={alt ?? ''} className={styles.midia} />
  ) : src ? (
    <img src={src} alt={alt ?? ''} className={styles.midia} loading="lazy" decoding="async" />
  ) : (
    /* O mock é decoração: o texto da seção ao lado já diz o mesmo. */
    <div className={styles.mock} data-aparelho={aparelho} aria-hidden="true">
      <Mockup tipo={mock} />
    </div>
  );

  return (
    <figure
      className={[styles.envelope, className].filter(Boolean).join(' ')}
      data-entra={entra}
      style={{ '--ordem': 1 } as CSSProperties}
    >
      {aparelho === 'celular' ? (
        <Celular>
          <div className={styles.telaCelular}>{conteudo}</div>
        </Celular>
      ) : (
        <div className={styles.notebook}>
          {/* Tampa e base num espaço 3D só (`.cena`): fechada, a tampa pousa
              sobre a mesa do teclado porque as duas giram na mesma dobradiça. */}
          <div className={styles.cena}>
            <div className={styles.tampa}>
              {/* A tampa é uma caixa: a frente (aro e tela), a casca de trás
                  recuada pela grossura e a borda de cima ligando as duas, que
                  fica de frente quando ela fecha. */}
              <span className={styles.costas} aria-hidden="true" />
              <span className={styles.espessura} aria-hidden="true" />
              <span className={styles.camera} aria-hidden="true" />
              <div className={styles.telaNotebook}>{conteudo}</div>
            </div>
            <div className={styles.base} aria-hidden="true">
              <span className={styles.teclado} />
              <span className={styles.trackpad} />
              <span className={styles.frente} />
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
