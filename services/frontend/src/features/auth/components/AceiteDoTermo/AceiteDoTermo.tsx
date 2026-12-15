import { Link } from 'react-router-dom';
import styles from './AceiteDoTermo.module.css';

type AceiteDoTermoProps = {
  aceito: boolean;
  onChange: (aceito: boolean) => void;
};

/**
 * A caixa de aceite do Termo de Consentimento (RNF09), igual no cadastro e no
 * "Completar perfil": as duas telas criam conta, e as duas só enviam com ela marcada.
 *
 * O `required` barra o envio desmarcado no navegador; quem garante de fato é o
 * servidor, que recusa criar o perfil sem o aceite. O termo abre em outra aba para o
 * formulário preenchido não se perder — e o link avisa disso a quem não vê a aba abrir.
 */
export function AceiteDoTermo({ aceito, onChange }: AceiteDoTermoProps) {
  return (
    <label className={styles.aceite}>
      <input
        type="checkbox"
        className={styles.caixa}
        checked={aceito}
        onChange={(e) => onChange(e.target.checked)}
        required
      />
      <span>
        Li e aceito o{' '}
        <Link to="/consentimento" target="_blank" className={styles.link}>
          Termo de Consentimento para dados de saúde
          <span className="sr-only"> (abre em nova aba)</span>
        </Link>
        .
      </span>
    </label>
  );
}
