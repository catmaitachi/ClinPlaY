import { Navigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { useAuth } from '../../../auth/useAuth';
/* Os rótulos de papel nasceram aqui e hoje têm dois donos, com o perfil. Fonte
   única, senão as duas telas passam a chamar a mesma coisa de nomes diferentes. */
import { ROTULO_PAPEL } from '../../../profile/constants';
import styles from './DashboardPage.module.css';

/** Destino pós-login. Placeholder até a área logada existir de verdade. */
export function DashboardPage() {
  const { usuario, sair } = useAuth();

  if (!usuario) return null;

  /* A home de quem administra é `/admin`, não esta tela: administrador não usa a
     área de tratamento. O desvio mora AQUI, e não no login, porque quem faz o
     login não conhece o papel — o `LoginForm` vive fora do `AuthProvider` para
     poder ser montado na landing, e ensiná-lo a decidir destino por papel
     obrigaria a puxar o perfil antes de navegar. */
  if (usuario.papel === 'ADMINISTRADOR') return <Navigate to="/admin" replace />;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo size={28} />
        <div className={styles.acoes}>
          <span className={styles.papel}>{ROTULO_PAPEL[usuario.papel]}</span>
          {/* Sem esta porta o perfil ficaria inalcançável: nada mais na área
              logada aponta para ele. Link de verdade, não `onClick` com
              navigate, que não abre em nova aba nem é anunciado como link. */}
          <ButtonLink to="/perfil" variant="ghost" size="sm" inline>
            Meu perfil
          </ButtonLink>
          <button type="button" className={styles.sair} onClick={() => void sair()}>
            Sair
          </button>
        </div>
      </header>

      <main className={styles.conteudo}>
        <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}!</h1>
        <p className={styles.subtitulo}>
          Sua conta está ativa. A área de treinos entra aqui nas próximas entregas.
        </p>

        {usuario.dadosProfissionais && !usuario.dadosProfissionais.verificado && (
          <p className={styles.aviso}>
            Seu registro profissional ainda não foi verificado. A validação junto ao
            conselho acontece automaticamente e não bloqueia o uso da plataforma.
          </p>
        )}

        <Button type="button" variant="secondary" compact onClick={() => void sair()}>
          Encerrar sessão
        </Button>
      </main>
    </div>
  );
}
