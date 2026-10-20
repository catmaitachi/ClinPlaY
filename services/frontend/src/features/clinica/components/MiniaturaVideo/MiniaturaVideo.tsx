import { PlayMark } from '../../../../components/ui/icons';
import { idYoutube } from '../../video';
import styles from '../../clinica.module.css';

/**
 * O palco do vídeo: miniatura do YouTube quando dá, ícone quando não dá.
 *
 * É IMAGEM, não `<iframe>`: o player do YouTube carrega centenas de kB e rastreadores
 * para cada cartão da biblioteca, e quem quer assistir clica e abre o vídeo. A proporção
 * 16:9 é reservada antes de a imagem chegar, então nada salta.
 */
export function MiniaturaVideo({ url, titulo }: { url: string | null; titulo: string }) {
  const id = idYoutube(url);
  return (
    <div className={styles.midia}>
      {id ? <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt={`Vídeo de execução: ${titulo}`} loading="lazy" width={480} height={360} />
        : <span aria-hidden="true"><PlayMark size={36} /></span>}
      {!url && <span className="sr-only">Sem vídeo de execução</span>}
    </div>
  );
}
