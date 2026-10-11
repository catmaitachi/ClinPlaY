import { Navigate, Outlet } from 'react-router-dom';
import { CabecalhoApp } from '../../../../components/layout/CabecalhoApp/CabecalhoApp';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../../../auth/useAuth';
import { ROTULO_PAPEL } from '../../../profile/constants';
import styles from './AreaClinicaLayout.module.css';

/**
 * A moldura de toda a área clínica (`/clinicas/**`): o mesmo `CabecalhoApp` da
 * administração e do dashboard, porque três cabeçalhos que fazem a mesma coisa divergem
 * na primeira mudança. Administrador não tem clínica, e volta para a casa dele.
 */
export function AreaClinicaLayout() {
  const { usuario, sair } = useAuth();
  if (!usuario) return null;
  if (usuario.papel === 'ADMINISTRADOR') return <Navigate to="/admin" replace />;
  return (
    <div className={styles.pagina}>
      <a href="#conteudo-clinica" className="skip-link">Pular para o conteúdo</a>
      <CabecalhoApp nome={usuario.nome} papel={ROTULO_PAPEL[usuario.papel]} avatar={usuario.avatar} onSair={() => void sair()}>
        <LogoHorizontal height={36} />
      </CabecalhoApp>
      <main id="conteudo-clinica" className={styles.conteudo}>
        <Outlet />
      </main>
    </div>
  );
}
