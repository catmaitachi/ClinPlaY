import { Link, Outlet } from 'react-router-dom';
import { BarraDoPaciente } from '../components/layout/BarraDoPaciente/BarraDoPaciente';
import { CabecalhoApp } from '../components/layout/CabecalhoApp/CabecalhoApp';
import { LogoHorizontal } from '../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../features/auth/useAuth';
import { ROTULO_PAPEL } from '../features/profile/constants';
import { SeloDaDemo } from '../features/auth/components/SessaoDeDemonstracao/SeloDaDemo';
import styles from './AppLayout.module.css';

/**
 * A casca das telas logadas de paciente e profissional, e do perfil de todos: o
 * cabeçalho do app e o fundo médio do sistema. A administração tem a sua
 * (`AdminLayout`), e a execução do exercício fica fora, em tela de foco. Para o
 * paciente, a coluna estreita, o retrato que rola com a página e a barra de baixo.
 */
export function AppLayout() {
  const { usuario, sair } = useAuth();
  if (!usuario) return null;
  const paciente = usuario.papel === 'PACIENTE';

  return (
    <div className={styles.pagina} data-paciente={paciente || undefined}>
      <a href="#conteudo-app" className="skip-link">
        Pular para o conteúdo
      </a>
      <CabecalhoApp
        nome={usuario.nome}
        papel={ROTULO_PAPEL[usuario.papel]}
        avatar={usuario.avatar}
        onSair={() => void sair()}
        retratoFixo={!paciente}
      >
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
      {paciente && <BarraDoPaciente />}
    </div>
  );
}
