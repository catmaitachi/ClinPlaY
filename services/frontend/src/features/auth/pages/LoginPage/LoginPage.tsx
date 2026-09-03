import { Link, Navigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { LoginForm } from '../../components/LoginForm';
import { useAuth } from '../../useAuth';
import form from '../../styles/authForm.module.css';

/**
 * Tela de login.
 *
 * Os campos e a lógica vivem em `components/LoginForm`, compartilhado com a
 * seção de cadastro da landing. A página cuida do que é dela: o layout com
 * banner, o desvio de quem já tem sessão e o erro que o `/auth/callback` traz.
 */
export function LoginPage() {
  const { session } = useAuth();
  const location = useLocation();

  // Erro trazido pelo /auth/callback quando o provedor recusa ou o link expira.
  const erroDoCallback = (location.state as { erro?: string } | null)?.erro ?? '';

  if (session) return <Navigate to="/dashboard" replace />;

  const banner = (
    <AuthBanner
      eyebrow="Fisioterapia gamificada"
      title={
        <>
          Cada exercício vira um <em>nível a mais</em> na sua recuperação.
        </>
      }
      subtitle="Acompanhe seu progresso, receba lembretes e mantenha a sequência que aproxima você da alta."
    />
  );

  const cabecalho = (
    <div className={form.header}>
      <Logo size={40} />
      <div className={form.heading}>
        <h2 className={form.title}>Bem-vindo de volta!</h2>
        <p className={form.subtitle}>Entre para continuar sua recuperação.</p>
      </div>
    </div>
  );

  const rodape = (
    <p className={form.footer}>
      Não tem uma conta?{' '}
      <Link
        to="/cadastro"
        viewTransition
        onClick={() => {
          document.documentElement.dataset.vtDir = 'forward';
        }}
      >
        Criar conta
      </Link>
    </p>
  );

  return (
    <AuthLayout banner={banner}>
      <LoginForm cabecalho={cabecalho} rodape={rodape} erroInicial={erroDoCallback} />
    </AuthLayout>
  );
}
