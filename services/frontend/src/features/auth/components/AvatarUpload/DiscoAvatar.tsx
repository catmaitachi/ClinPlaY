import { CameraIcon } from '../../../../components/ui/icons';
import styles from './AvatarUpload.module.css';

type DiscoAvatarProps = {
  /** URL da imagem a mostrar, ou `null` para o disco tracejado vazio. */
  imagem: string | null;
  /** Layout em linha (disco de 56px) em vez de empilhado (86px). */
  emLinha: boolean;
  onClick: () => void;
};

/**
 * O botão circular do avatar: disco tracejado quando vazio, foto quando cheio,
 * com o badge "+" no canto.
 *
 * Vive num arquivo próprio porque é a peça que carrega TODA a diferença de
 * tamanho entre os dois layouts do `AvatarUpload` (disco, ícone e badge). Junto
 * com o resto, essas ramificações somavam mais caminhos do que cabe numa função
 * que ainda escolhe entre dois layouts inteiros. Compartilha o CSS module do
 * `AvatarUpload` de propósito: é a mesma peça, não um componente do sistema.
 */
export function DiscoAvatar({ imagem, emLinha, onClick }: DiscoAvatarProps) {
  const disco = emLinha ? 56 : 86;
  const badge = emLinha ? 24 : 30;

  return (
    <button type="button" className={styles.trigger} onClick={onClick} aria-label="Adicionar avatar">
      <span
        className={[styles.disc, imagem && styles.discCheio].filter(Boolean).join(' ')}
        style={{ width: disco, height: disco }}
      >
        {imagem ? (
          <img src={imagem} alt="Avatar" className={styles.preview} />
        ) : (
          <CameraIcon size={emLinha ? 22 : 30} />
        )}
      </span>
      <span
        className={styles.badge}
        style={{ width: badge, height: badge, fontSize: emLinha ? 15 : 18 }}
      >
        +
      </span>
    </button>
  );
}
