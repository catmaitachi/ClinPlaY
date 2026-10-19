import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { enderecoDoPlayer, servicoDoVideo } from '../../../../lib/video/video';
import styles from './VideoDoExercicio.module.css';

type Props = {
  nome: string;
  video: string | null;
  /** Sem vídeo, quem edita vê o convite para adicionar um. */
  aoAdicionar?: () => void;
  /** Encher a altura que recebe (ao lado do celular, no `MoldeDoExercicio`) em vez do 16:9. */
  preencher?: boolean;
};

/**
 * O vídeo de apoio em destaque: um palco 16:9 no topo do exercício, com o player
 * do YouTube ou do Vimeo dentro da tela (EXE-Q1) e, embaixo, o link para abrir no
 * serviço. O player só carrega quando chega perto da tela. Sem vídeo, o palco
 * fica vazio e diz isso; para quem edita, ele convida a adicionar.
 */
export function VideoDoExercicio({ nome, video, aoAdicionar, preencher = false }: Props) {
  const player = video ? enderecoDoPlayer(video) : null;

  if (!video) {
    return (
      <div className={styles.palco} data-vazio data-preencher={preencher || undefined}>
        <Simbolo nome="videocam" tamanho={2.2} className={styles.icone} />
        <p className={styles.vazio}>Sem vídeo de apoio</p>
        {aoAdicionar && (
          <button type="button" className={styles.adicionar} onClick={aoAdicionar}>
            Adicionar um link
          </button>
        )}
      </div>
    );
  }

  return (
    <figure className={styles.video} data-preencher={preencher || undefined}>
      {player ? (
        <div className={styles.palco}>
          <iframe
            className={styles.player}
            src={player}
            title={`Vídeo de apoio: ${nome}`}
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div className={styles.palco} data-vazio>
          <Simbolo nome="videocam" tamanho={2.2} className={styles.icone} />
        </div>
      )}
      <figcaption>
        <a href={video} target="_blank" rel="noreferrer" className={styles.link}>
          Abrir no {servicoDoVideo(video) ?? 'navegador'}
          <span className="sr-only"> (abre em nova aba)</span>
        </a>
      </figcaption>
    </figure>
  );
}
