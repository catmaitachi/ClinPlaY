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
      <div className={styles.carregando} role="status" aria-live="polite">
        <span className={styles.spinner} aria-hidden />
        <span className={styles.texto}>Carregando…</span>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;
  if (!emailConfirmado) return <Navigate to="/verificar-email" replace />;
  if (!usuario) return <Navigate to="/completar-perfil" replace />;
  if (usuario.status !== 'ATIVO') return <Navigate to="/conta-em-analise" replace />;

  return <Outlet />;
}
