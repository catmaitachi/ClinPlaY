import { Navigate } from 'react-router-dom';
import { CabecalhoApp } from '../../../../components/layout/CabecalhoApp/CabecalhoApp';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { ROTULO_PAPEL } from '../../../profile/constants';
import type { Perfil } from '../../../auth/types';
import { useAuth } from '../../../auth/useAuth';
import { AreasAdmin } from '../../components/AreasAdmin/AreasAdmin';
import { SecaoConselhos } from '../../components/SecaoConselhos/SecaoConselhos';
import { useConselhosAdmin } from '../../hooks/useConselhosAdmin';
import styles from './AdminPage.module.css';

/**
 * Home do administrador.
 *
 * ---- Ela é a HOME, e não uma sub-área do painel ----
 *
 * Quem administra não usa a área de tratamento: o `DashboardPage` manda o
 * administrador para cá, e é por isso que esta página tem cabeçalho próprio, com
 * marca e saída, em vez de viver dentro do cromo do app.
 *
 * ---- A guarda de papel fica aqui ----
 *
 * O `ProtectedRoute` já garantiu sessão, e-mail confirmado, perfil provisionado e
 * conta liberada — e o último item importa mais do que parece: administrador
 * NASCE bloqueado, então quem chega até aqui já foi aprovado à mão no banco. Falta
 * só a checagem de papel, e ela é de tela porque é a única rota com essa regra;
 * um componente de rota só para ela seria mais peça que problema.
 *
 * A guarda do cliente é conveniência, não segurança: quem protege os dados é o
 * `SecurityConfig`, que exige `ROLE_ADMINISTRADOR` em todo `/api/admin/**`. Se
 * esta linha sumisse, um paciente veria a moldura da tela e nenhum dado dentro
 * dela.
 */
export function AdminPage() {
  const { usuario } = useAuth();

  if (!usuario) return null;
  if (usuario.papel !== 'ADMINISTRADOR') return <Navigate to="/dashboard" replace />;

  return <AdminPageConteudo usuario={usuario} />;
}

/**
 * O conteúdo já com o papel confirmado.
 *
 * A divisão em dois componentes existe pela regra dos hooks: `useConselhosAdmin`
 * dispara uma requisição a `/api/admin/conselhos` no `useEffect`, e chamá-lo
 * antes do `Navigate` faria todo paciente que digitasse `/admin` bater num
 * endpoint que vai responder 403. Com a guarda num componente e o hook no outro,
 * a requisição só existe para quem pode fazê-la.
 */
function AdminPageConteudo({ usuario }: { usuario: Perfil }) {
  const admin = useConselhosAdmin();
  const { sair } = useAuth();

  return (
    <div className={styles.pagina}>
      <a href="#areas" className="skip-link">
        Pular para as áreas
      </a>

      {/* Só a marca à esquerda, e isso é o estado de HOJE do administrador, não
          uma regra da casca: a fenda existe justamente para cada papel pôr ali o
          que o contexto dele pede. */}
      <CabecalhoApp
        nome={usuario.nome}
        papel={ROTULO_PAPEL[usuario.papel]}
        avatar={usuario.avatar}
        onSair={() => void sair()}
      >
        {/* 36, o mesmo da landing: a mesma marca em dois tamanhos lê como dois
            produtos. */}
        <LogoHorizontal height={36} />
      </CabecalhoApp>

      <main className={styles.conteudo}>
        <div className={styles.intro}>
          <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}</h1>
          <p className={styles.subtitulo}>
            O que a plataforma tem hoje, e o que dá para mexer daqui.
          </p>
        </div>

        <section id="areas" aria-label="Áreas da administração">
          {/* O número vem do estado real, e só existe para a área que mede algo.
              Nas outras três a ausência é dita, não preenchida com zero: zero
              inventado numa tela de administração é pior que lacuna, porque
              parece dado. */}
          <AreasAdmin
            numeros={{
              conselhos: {
                valor: admin.carregando ? '—' : String(admin.total),
                rotulo: admin.total === 1 ? 'cadastrado' : 'cadastrados',
              },
            }}
          />
        </section>

        <SecaoConselhos admin={admin} />
      </main>
    </div>
  );
}
