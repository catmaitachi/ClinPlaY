import { Link, ScrollRestoration, useLocation } from 'react-router-dom';
import { chaveDaRolagem } from '../../../lib/rolagem';
import { Simbolo, type NomeSimbolo } from '../../ui/Simbolo/Simbolo';
import styles from './BarraDoPaciente.module.css';

const DESTINOS: Array<{ to: string; icone: NomeSimbolo; rotulo: string; tambem?: string }> = [
  { to: '/dashboard', icone: 'home', rotulo: 'Início' },
  /* Um tratamento aberto acende a aba de onde ele se abre. */
  { to: '/tratamentos', icone: 'physical_therapy', rotulo: 'Tratamentos', tambem: '/acompanhamentos' },
  { to: '/consultas', icone: 'calendar_month', rotulo: 'Consultas' },
  { to: '/perfil', icone: 'person', rotulo: 'Perfil' },
];

/**
 * A navegação do paciente (22/10/2026): quatro destinos fixos no pé da tela, ao
 * alcance do polegar, cada um com ícone E nome, porque ícone sozinho é adivinhação
 * para quem tem mais idade. O aceso tem o ícone cheio numa pílula verde.
 *
 * A barra é fixa e o espaço dela é reservado no fluxo pelo próprio componente: quem
 * a usa não precisa lembrar de somar folga embaixo da página.
 */
export function BarraDoPaciente() {
  const { pathname } = useLocation();

  return (
    <>
      {/* Trocar de destino começa a tela pelo topo (e voltar devolve a rolagem): sem isto,
          quem rolou o início e tocou em Consultas caía no meio da outra página. */}
      <ScrollRestoration getKey={chaveDaRolagem} />
      <div className={styles.reserva} aria-hidden="true" />
      <nav className={styles.barra} aria-label="Principal">
        <ul className={styles.lista}>
          {DESTINOS.map((d) => {
            const aceso = pathname.startsWith(d.to) || (d.tambem !== undefined && pathname.startsWith(d.tambem));
            return (
              <li key={d.to}>
                <Link to={d.to} className={styles.item} aria-current={aceso ? 'page' : undefined}>
                  <span className={styles.icone}>
                    <Simbolo nome={d.icone} tamanho={1.6} cheio={aceso} />
                  </span>
                  {d.rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
