import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, TextField, PasswordField, Button, GoogleButton, Divider } from '../../../../components/ui';
import { MailIcon } from '../../../../components/ui/icons';
import form from '../authForm.module.css';

/** Tela de login: e-mail + senha, "Esqueci minha senha" e login com Google. */
export function LoginPage() {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  };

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

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Bem-vindo de volta!</h2>
            <p className={form.subtitle}>Entre para continuar sua recuperação.</p>
          </div>
        </div>

        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          icon={<MailIcon />}
        />

        <PasswordField autoComplete="current-password" />

        <div className={form.forgotRow}>
          <Link to="/esqueci-senha" className={form.link}>
            Esqueci minha senha
          </Link>
        </div>

        <Button type="submit" compact>
          Entrar
        </Button>

        <Divider label="ou" />

        <GoogleButton />

        <p className={form.footer}>
          Não tem uma conta?{' '}
          <Link
            to="/cadastro"
            viewTransition
            onClick={() => {
              document.documentElement.dataset.vtDir = 'forward';
            }}
          >
            Cadastrar
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
