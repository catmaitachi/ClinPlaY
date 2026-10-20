import { NavLink } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './AbasDaFolha.module.css';

/**
 * As duas vistas da folha: o mês (contracheques) e os contratos.
 *
 * São links (`NavLink`), e não o `Segmentado`, porque cada vista tem endereço próprio:
 * dá para abrir em outra aba, voltar com o botão do navegador e mandar o link. O
 * material é o do `Segmentado` (trilho em poço, a escolhida sai dele), para as duas
 * peças lerem como parentes.
 *
 * A rescisão não tem aba: ela é de uma pessoa, e se chega a ela pela linha do contrato.
 */
export function AbasDaFolha({ clinicaId }: { clinicaId: string }) {
  const base = `/clinicas/${clinicaId}/folha`;
  const classe = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.aba} ${styles.ativa}` : styles.aba);
  return (
    <nav className={styles.trilho} aria-label="Vistas da folha">
      <NavLink to={base} end className={classe}>
        <Simbolo nome="receipt_long" tamanho={1.05} />
        Mês
      </NavLink>
      <NavLink to={`${base}/contratos`} className={classe}>
        <Simbolo nome="contract" tamanho={1.05} />
        Contratos
      </NavLink>
    </nav>
  );
}
