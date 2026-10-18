import { Link, NavLink } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { MinhaClinica } from '../../types';
import menu from '../MenuDaClinica/MenuDaClinica.module.css';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from './MenuSemClinica.module.css';

const PORTAS: Array<{ para: string; rotulo: string; icone: NomeSimbolo }> = [
  { para: '/clinicas/nova', rotulo: 'Criar clínica', icone: 'add' },
  { para: '/clinicas/procurar', rotulo: 'Entrar em clínica', icone: 'search' },
];

/**
 * O menu lateral das telas fora de uma clínica (criar e procurar): as duas portas
 * e, para quem já tem clínica, a volta para a última aberta. Mesmo desenho do
 * menu da clínica; no celular vira uma faixa no topo.
 */
export function MenuSemClinica({ voltarPara }: { voltarPara: MinhaClinica | null }) {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${menu.item}`);
  return (
    <div className={menu.menu}>
      <ul ref={realce.ref} className={`${menu.itens} ${styles.itens} ${realce.classe}`}>
        {voltarPara && (
          <li className={styles.voltar}>
            <Link to={`/clinicas/${voltarPara.id}/tratamentos`} className={menu.item}>
              <Simbolo nome="chevron_right" tamanho={1.3} className={`${menu.icone} ${styles.seta}`} />
              <span className={menu.rotulo}>{voltarPara.nome}</span>
            </Link>
          </li>
        )}
        {PORTAS.map((p) => (
          <li key={p.para}>
            <NavLink to={p.para} className={menu.item}>
              {({ isActive }) => (
                <>
                  <Simbolo nome={p.icone} cheio={isActive} tamanho={1.3} className={menu.icone} />
                  <span className={menu.rotulo}>{p.rotulo}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
