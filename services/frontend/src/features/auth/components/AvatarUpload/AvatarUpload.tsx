import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { CameraIcon } from '../../../../components/ui/icons';
import {
  AVATAR_MAX_BYTES,
  AVATAR_TIPOS_ACEITOS,
  formatarMegabytes,
  validarAvatar,
} from '../../../../lib';
import styles from './AvatarUpload.module.css';

type AvatarUploadProps = {
  /** 'stacked' (mobile, disco grande) ou 'row' (desktop, disco + texto). */
  layout?: 'stacked' | 'row';
  /** Recebe o arquivo já validado, ou `null` quando a escolha é descartada. */
  onChange?: (file: File | null) => void;
  /** Avatar já salvo, para pré-visualizar sem nova escolha. */
  urlAtual?: string;
};

/** Upload de avatar com pré-visualização circular. Disco tracejado + badge "+". */
export function AvatarUpload({ layout = 'stacked', onChange, urlAtual }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pick = () => inputRef.current?.click();

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setErro('');

    // Validar aqui, e não só no envio, evita subir 40 MB para o servidor recusar depois.
    const problema = file ? validarAvatar(file) : null;
    if (problema) {
      setErro(problema);
      e.target.value = '';
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      onChange?.(null);
      return;
    }

    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
    onChange?.(file);
  };

  const discSize = layout === 'row' ? 56 : 86;
  const badgeSize = layout === 'row' ? 24 : 30;
  const imagem = preview ?? urlAtual ?? null;

  const disc = (
    <button type="button" className={styles.trigger} onClick={pick} aria-label="Adicionar avatar">
      <span className={styles.disc} style={{ width: discSize, height: discSize }}>
        {imagem ? (
          <img src={imagem} alt="Avatar" className={styles.preview} />
        ) : (
          <CameraIcon size={layout === 'row' ? 22 : 30} />
        )}
      </span>
      <span
        className={styles.badge}
        style={{ width: badgeSize, height: badgeSize, fontSize: layout === 'row' ? 15 : 18 }}
      >
        +
      </span>
    </button>
  );

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={AVATAR_TIPOS_ACEITOS.join(',')}
      hidden
      onChange={handleFile}
    />
  );

  const limite = `JPG, PNG, WEBP ou GIF, até ${formatarMegabytes(AVATAR_MAX_BYTES)}.`;

  if (layout === 'row') {
    return (
      <div className={`${styles.row} ${erro ? styles.comErro : ''}`}>
        {disc}
        <div className={styles.rowText}>
          <div className={styles.title}>Adicionar avatar</div>
          <div className={erro ? styles.erro : styles.hint} role={erro ? 'alert' : undefined}>
            {erro || limite}
          </div>
        </div>
        {input}
      </div>
    );
  }

  return (
    <div className={styles.stacked}>
      {disc}
      <span className={styles.caption}>Adicionar avatar</span>
      <span className={erro ? styles.erro : styles.hint} role={erro ? 'alert' : undefined}>
        {erro || limite}
      </span>
      {input}
    </div>
  );
}
