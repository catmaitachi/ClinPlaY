import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../useAuth';
import styles from '../../../../routes/ProtectedRoute.module.css';

/**
 * Lê o erro que o provider devolve no retorno. O Supabase usa a query no fluxo PKCE e o
 * fragmento no implícito, então vale olhar os dois.
 */
function erroDoRetorno(): string {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const codigo = query.get('error') ?? hash.get('error');
  if (!codigo) return '';

  const descricao = query.get('error_description') ?? hash.get('error_description') ?? '';
  return codigo === 'access_denied'
    ? 'Login cancelado. Você não autorizou o acesso.'
    : descricao.replace(/\+/g, ' ') || 'Não foi possível concluir o login com esse provedor.';
}

/**
 * Retorno dos fluxos que voltam pela URL (OAuth, magic link). O `detectSessionInUrl`
 * do supabase-js consome o token; aqui só esperamos o `AuthContext` reagir.
 */
export function CallbackPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const erro = erroDoRetorno();
    if (erro) {
      navigate('/login', { replace: true, state: { erro } });
      return;
    }

    if (loading) return;

    // Sem sessão e sem erro explícito: o link expirou ou já foi usado.
    navigate(session ? '/dashboard' : '/login', {
      replace: true,
      ...(session ? {} : { state: { erro: 'O login expirou. Tente novamente.' } }),
    });
  }, [session, loading, navigate]);

  return (
    <div className={styles.carregando} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden />
      <span className={styles.texto}>Concluindo login…</span>
    </div>
  );
}
