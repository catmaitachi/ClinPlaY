import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CabecalhoApp } from '../../../../components/layout/CabecalhoApp/CabecalhoApp';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { SeloDaDemo } from '../../../auth/components/SessaoDeDemonstracao/SeloDaDemo';
import { useAuth } from '../../../auth/useAuth';
import { NAVEGACAO_ADMIN } from '../../constants';
import styles from './AdminLayout.module.css';

export function AdminLayout() {
  const { usuario, sair } = useAuth();
  const { pathname } = useLocation();
  if (!usuario) return null;
  if (usuario.papel !== 'ADMINISTRADOR') return <Navigate to="/dashboard" replace />;
  const pagina = NAVEGACAO_ADMIN.find((p) => p.to === pathname) ?? NAVEGACAO_ADMIN[0];
  return (
    <div className={styles.pagina}>
      <a href="#conteudo-admin" className="skip-link">Pular para o conteúdo</a>
      <CabecalhoApp nome={usuario.nome} papel="Administrador" avatar={usuario.avatar} onSair={() => void sair()}>
        <div className={styles.inicio}>
          <LogoHorizontal height={36} />
          <SeloDaDemo />
        </div>
      </CabecalhoApp>
      <main id="conteudo-admin" className={styles.conteudo}>
        <nav className={styles.navegacao} aria-label="Administração">
          {NAVEGACAO_ADMIN.map((p) => <NavLink key={p.to} to={p.to} end className={({ isActive }) => `${styles.link} ${isActive ? styles.selecionado : ''}`}>{p.rotulo}</NavLink>)}
        </nav>
        <header className={styles.intro}>
          <h1>{pathname === '/admin' ? `Olá, ${usuario.nome.split(' ')[0]}` : pagina.rotulo}</h1>
          <p>{pagina.descricao}</p>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
