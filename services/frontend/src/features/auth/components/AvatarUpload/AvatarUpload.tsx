import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { CameraIcon } from '../../../../components/ui/icons';
import styles from './AvatarUpload.module.css';

type AvatarUploadProps = {
  /** 'stacked' (mobile, disco grande) ou 'row' (desktop, disco + texto). */
  layout?: 'stacked' | 'row';
  onChange?: (file: File | null) => void;
};

/** Upload de avatar com pré-visualização circular. Disco tracejado + badge "+". */
export function AvatarUpload({ layout = 'stacked', onChange }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pick = () => inputRef.current?.click();

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
    onChange?.(file);
  };

  const discSize = layout === 'row' ? 56 : 86;
  const badgeSize = layout === 'row' ? 24 : 30;

  const disc = (
    <button type="button" className={styles.trigger} onClick={pick} aria-label="Adicionar avatar">
      <span className={styles.disc} style={{ width: discSize, height: discSize }}>
        {preview ? (
          <img src={preview} alt="Avatar" className={styles.preview} />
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
      accept="image/png,image/jpeg"
      hidden
      onChange={handleFile}
    />
  );

  if (layout === 'row') {
    return (
      <div className={styles.row}>
        {disc}
        <div className={styles.rowText}>
          <div className={styles.title}>Adicionar avatar</div>
          <div className={styles.hint}>JPG ou PNG, até 5 MB.</div>
        </div>
        {input}
      </div>
    );
  }

  return (
    <div className={styles.stacked}>
      {disc}
      <span className={styles.caption}>Adicionar avatar</span>
      {input}
    </div>
  );
}
