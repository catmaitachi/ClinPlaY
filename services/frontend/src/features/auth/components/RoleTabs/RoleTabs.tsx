import type { Role } from '../../types';
import { ROLE_OPTIONS } from '../../constants/roles';
import styles from './RoleTabs.module.css';

type RoleTabsProps = {
  value: Role;
  onChange: (role: Role) => void;
  /** Exibe o papel de administrador (após liberação pela chave secreta). */
  showAdmin?: boolean;
  /** Rótulo acima das abas ("Cadastrar como"). */
  caption?: string;
};

/** Seletor de papel (Paciente / Fisioterapeuta / Administrador oculto). */
export function RoleTabs({ value, onChange, showAdmin = false, caption }: RoleTabsProps) {
  const options = ROLE_OPTIONS.filter((o) => !o.hidden || showAdmin);

  return (
    <div className={styles.wrap}>
      {caption && <span className={styles.caption}>{caption}</span>}
      <div className={styles.tabs} role="tablist">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={value === o.id}
            className={`${styles.tab} ${value === o.id ? styles.active : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
