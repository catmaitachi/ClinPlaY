import { Link, Outlet } from 'react-router-dom';
import { CabecalhoApp } from '../components/layout/CabecalhoApp/CabecalhoApp';
import { LogoHorizontal } from '../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../features/auth/useAuth';
import { ROTULO_PAPEL } from '../features/profile/constants';
import { SeloDaDemo } from '../features/auth/components/SessaoDeDemonstracao/SeloDaDemo';
import styles from './AppLayout.module.css';

/**
 * A casca das telas logadas de paciente e profissional: o cabeçalho do app e o
 * fundo médio do sistema. A administração tem a sua (`AdminLayout`), o perfil
 * tem a capa própria, e a execução do exercício fica fora, em tela de foco.
 */
export function AppLayout() {
  const { usuario, sair } = useAuth();
  if (!usuario) return null;

  return (
    <div className={styles.pagina}>
      <a href="#conteudo-app" className="skip-link">
        Pular para o conteúdo
      </a>
      <CabecalhoApp nome={usuario.nome} papel={ROTULO_PAPEL[usuario.papel]} avatar={usuario.avatar} onSair={() => void sair()}>
        {/* 36, o mesmo da landing: a mesma marca em dois tamanhos lê como dois produtos.
            Ela leva ao início de cada papel. */}
        <div className={styles.inicio}>
          <Link to="/dashboard" className={styles.marca} aria-label="ClinPlaY, início">
            <LogoHorizontal height={36} />
          </Link>
          <SeloDaDemo />
        </div>
      </CabecalhoApp>
      {/* O marco principal é da casca, e não de cada tela: assim a mesma tela (o
          acompanhamento) cabe aqui e dentro do painel do profissional, que tem o seu. */}
      <main id="conteudo-app" className={styles.conteudo}>
        <Outlet />
      </main>
    </div>
  );
}
