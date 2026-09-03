import { Link, Navigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { CadastroForm } from '../../components/CadastroForm';
import { useAuth } from '../../useAuth';
import form from '../../styles/authForm.module.css';

/**
 * Tela de cadastro.
 *
 * Os campos e a lógica vivem em `components/CadastroForm`, compartilhado com a
 * seção de cadastro da landing (incluindo papéis, avatar, campos profissionais e
 * o desbloqueio do cadastro administrativo). A página cuida do layout com banner
 * e do desvio de quem já tem sessão.
 */
export function RegisterPage() {
  const { session } = useAuth();

  if (session) return <Navigate to="/dashboard" replace />;

  const banner = (
    <AuthBanner
      eyebrow="Comece agora"
      title={
        <>
          Um perfil, <em>toda a sua jornada</em> de recuperação.
        </>
      }
      subtitle="Paciente ou fisioterapeuta: seus dados, protocolos e conquistas em um só lugar."
    />
  );

  const cabecalho = (
    <div className={form.header}>
      <Logo size={40} />
      <div className={form.heading}>
        <h2 className={form.title}>Criar sua conta</h2>
        <p className={form.subtitle}>Escolha seu perfil e preencha seus dados.</p>
      </div>
    </div>
  );

  const rodape = (
    <p className={form.footer}>
      Já tem uma conta?{' '}
      <Link
        to="/login"
        viewTransition
        onClick={() => {
          document.documentElement.dataset.vtDir = 'back';
        }}
      >
        Entrar
      </Link>
    </p>
  );

  return (
    <AuthLayout banner={banner}>
      <CadastroForm cabecalho={cabecalho} rodape={rodape} />
    </AuthLayout>
  );
}
