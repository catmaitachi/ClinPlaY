import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import styles from './ProtectedRoute.module.css';

/**
 * Porteiro das rotas privadas. A ordem das checagens espelha o funil do cadastro:
 * sessão → e-mail confirmado → perfil provisionado → conta liberada.
 */
export function ProtectedRoute() {
  const { session, usuario, loading, emailConfirmado } = useAuth();

  if (loading) {
    return (
      /* `aria-busy` mais um texto só para leitor de tela: a espera continua
         anunciada mesmo quando a animação do esqueleto não roda. As barras são
         decoração pura e ficam escondidas da árvore de acessibilidade, senão o
         leitor anunciaria meia dúzia de caixas vazias. */
      <div className={styles.carregando} role="status" aria-busy="true" aria-live="polite">
        <span className="sr-only">Carregando sua conta…</span>

        <div className={styles.barra} aria-hidden="true">
          <span className={`${styles.linha} ${styles.marca}`} />
          <span className={`${styles.linha} ${styles.acao}`} />
        </div>

        <div className={styles.corpo} aria-hidden="true">
          <span className={`${styles.linha} ${styles.titulo}`} />
          <span className={`${styles.linha} ${styles.texto}`} />
          <span className={`${styles.linha} ${styles.bloco}`} />
        </div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;
  if (!emailConfirmado) return <Navigate to="/verificar-email" replace />;
  if (!usuario) return <Navigate to="/completar-perfil" replace />;
  if (usuario.status !== 'ATIVO') return <Navigate to="/conta-em-analise" replace />;

  return <Outlet />;
}
