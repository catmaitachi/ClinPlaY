import type { ReactNode } from 'react';
import { DotMesh } from '../../background/DotMesh';
import doctorPatient from '../../../assets/medico-e-paciente.png';
import styles from './AuthBanner.module.css';

type AuthBannerProps = {
  /** Texto da tag superior (ex.: "Fisioterapia gamificada"). */
  eyebrow: string;
  /** Título; use <em> para destacar em amarelo. */
  title: ReactNode;
  subtitle: string;
};

/** Banner promocional verde com malha de pontos e ilustração médico + paciente. */
export function AuthBanner({ eyebrow, title, subtitle }: AuthBannerProps) {
  return (
    <div className={styles.banner}>
      <DotMesh className={styles.mesh} color="#ffffff" spacing={26} baseOpacity={0.14} />
      <div className={styles.content}>
        <span className={styles.badge}>
          <span className={styles.badgeDot} />
          {eyebrow}
        </span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>
      <img src={doctorPatient} alt="Médico e paciente" className={styles.image} />
    </div>
  );
}
