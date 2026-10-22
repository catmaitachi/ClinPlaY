import { NavLink } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { ITENS_DO_MENU, itensDoMenu, type ItemDoMenu } from '../../cargo';
import { contagemDoItem, useClinicaAberta } from '../../contexto';
import { AlternarModoSeguro } from '../AlternarModoSeguro/AlternarModoSeguro';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from './MenuDaClinica.module.css';

type Props = { recolhido: boolean; aoAlternar: () => void };

/**
 * O menu lateral: os destinos que o cargo libera, o modo seguro e o botão de
 * recolher. Recolhido, fica só nos ícones (o nome vira dica e texto de leitor de
 * tela), e a escolha é lembrada neste navegador.
 *
 * O item ativo afunda num poço: é o "trilho de abas" do design system, a área
 * que recebe a escolha.
 */
export function MenuDaClinica({ recolhido, aoAlternar }: Props) {
  const aberta = useClinicaAberta();
  const itens = aberta.painel ? itensDoMenu(aberta.painel) : (['tratamentos', 'agenda'] as ItemDoMenu[]);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.item}`);

  return (
    <div className={styles.menu}>
      <ul ref={realce.ref} className={`${styles.itens} ${realce.classe}`}>
        {itens.map((item) => {
          const { rotulo, icone } = ITENS_DO_MENU[item];
          const contagem = contagemDoItem(item, aberta);
          return (
            <li key={item}>
              <NavLink to={`/clinicas/${aberta.clinicaId}/${item}`} className={styles.item} title={recolhido ? rotulo : undefined}>
                {({ isActive }) => (
                  <>
                    <Simbolo nome={icone} cheio={isActive} tamanho={1.2} className={styles.icone} />
                    <span className={styles.rotulo}>{rotulo}</span>
                    {contagem > 0 && (
                      <span className={styles.contagem}>
                        {contagem}
                        <span className="sr-only">{item === 'tratamentos' ? ' pedem atenção' : ' hoje'}</span>
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>

      <div className={styles.pe}>
        <AlternarModoSeguro aoMudar={aberta.recarregar} />
        {/* Entre 60rem e 75rem o menu já nasce estreito: o botão sai, porque não teria efeito. */}
        <button type="button" className={styles.recolher} onClick={aoAlternar} aria-pressed={recolhido}>
          <Simbolo nome={recolhido ? 'left_panel_open' : 'left_panel_close'} tamanho={1.2} />
          <span className={styles.rotulo}>Recolher menu</span>
        </button>
      </div>
    </div>
  );
}
