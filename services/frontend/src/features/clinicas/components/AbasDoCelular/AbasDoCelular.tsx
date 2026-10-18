import { NavLink, useLocation } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useDivulgacao } from '../../../../hooks/useDivulgacao';
import { ITENS_DO_MENU, itensDoMenu } from '../../cargo';
import { contagemDoItem, useClinicaAberta } from '../../contexto';
import { AlternarModoSeguro } from '../AlternarModoSeguro/AlternarModoSeguro';
import styles from './AbasDoCelular.module.css';

type Aba = { destino: 'tratamentos' | 'agenda' | 'ao-vivo'; rotulo: string; icone: NomeSimbolo };

const ABAS: Aba[] = [
  { destino: 'tratamentos', rotulo: 'Acompanhamentos', icone: 'clinical_notes' },
  { destino: 'agenda', rotulo: 'Agenda', icone: 'calendar_month' },
  { destino: 'ao-vivo', rotulo: 'Ao vivo', icone: 'sensors' },
];

/**
 * O menu do painel no celular: as três abas do dia a dia embaixo, ao alcance do
 * polegar, e "Mais" com o resto do que o cargo libera e o modo seguro. O trilho
 * ao vivo, que no desktop fica à direita, aqui é a aba "Ao vivo".
 */
export function AbasDoCelular() {
  const aberta = useClinicaAberta();
  const mais = useDivulgacao();
  const { pathname } = useLocation();
  const resto = aberta.painel ? itensDoMenu(aberta.painel).filter((i) => i !== 'tratamentos' && i !== 'agenda') : [];
  const noResto = resto.some((i) => pathname.startsWith(`/clinicas/${aberta.clinicaId}/${i}`));

  return (
    <nav className={styles.abas} aria-label="Menu da clínica">
      {ABAS.map((a) => {
        const contagem = contagemDoItem(a.destino, aberta);
        return (
          <NavLink key={a.destino} to={`/clinicas/${aberta.clinicaId}/${a.destino}`} className={styles.aba}>
            {({ isActive }) => (
              <>
                <span className={styles.icone}>
                  <Simbolo nome={a.icone} cheio={isActive} tamanho={1.4} />
                  {contagem > 0 && (
                    <span className={styles.contagem}>
                      {contagem}
                      <span className="sr-only">{a.destino === 'tratamentos' ? ' pedem atenção' : a.destino === 'agenda' ? ' hoje' : ' pedidos'}</span>
                    </span>
                  )}
                </span>
                {a.rotulo}
              </>
            )}
          </NavLink>
        );
      })}

      <div className={styles.mais} ref={mais.areaRef}>
        <button type="button" className={styles.aba} data-ativa={noResto || undefined} onClick={mais.alternar} {...mais.gatilho}>
          <span className={styles.icone}>
            <Simbolo nome="more_horiz" tamanho={1.4} />
          </span>
          Mais
        </button>
        <div className={styles.folha} {...mais.painel}>
          {resto.length > 0 && (
            <ul className={styles.itens}>
              {resto.map((i) => (
                <li key={i}>
                  <NavLink to={`/clinicas/${aberta.clinicaId}/${i}`} className={styles.item} onClick={mais.fechar}>
                    <Simbolo nome={ITENS_DO_MENU[i].icone} tamanho={1.3} />
                    {ITENS_DO_MENU[i].rotulo}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
          <AlternarModoSeguro aoMudar={aberta.recarregar} />
        </div>
      </div>
    </nav>
  );
}
