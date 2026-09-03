import type { ReactNode } from 'react';
import doctorPatient from '../../../assets/medico-e-paciente.png';
import styles from './AuthBanner.module.css';

type AuthBannerProps = {
  /** Texto da tag superior (ex.: "Fisioterapia gamificada"). */
  eyebrow: string;
  /** Título; use <em> para destacar em amarelo. */
  title: ReactNode;
  subtitle: string;
};

/** Banner promocional verde com ilustração médico + paciente. */
export function AuthBanner({ eyebrow, title, subtitle }: AuthBannerProps) {
  return (
    <div className={styles.banner}>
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
