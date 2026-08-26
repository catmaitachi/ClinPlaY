import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import {
  Logo,
  TextField,
  PasswordField,
  Button,
  GoogleButton,
  Divider,
} from '../../../../components/ui';
import { MailIcon } from '../../../../components/ui/icons';
import { useAuth } from '../../useAuth';
import { ehEmailNaoConfirmado } from '../../api';
import { guardarEmailPendente } from '../../emailPendente';
import { EMAIL_MAX_LENGTH } from '../../utils';
import type { ProvedorSocial } from '../../types';
import form from '../authForm.module.css';

/** Tela de login: e-mail + senha, "Esqueci minha senha" e login social. */
export function LoginPage() {
  const { session, entrarComProvider, entrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Erro trazido pelo /auth/callback quando o provedor recusa ou o link expira.
  const erroDoCallback = (location.state as { erro?: string } | null)?.erro ?? '';

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(erroDoCallback);
  const [enviando, setEnviando] = useState(false);

  if (session) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);

    try {
      await entrar({ email, senha });
      navigate('/dashboard', { replace: true });
    } catch (falha) {
      // Conta existe, credencial certa, e-mail pendente: não é erro de senha. Levamos
      // para a verificação levando o e-mail junto, que é o que a tela precisa.
      if (ehEmailNaoConfirmado(falha)) {
        guardarEmailPendente(email);
        navigate('/verificar-email', { replace: true });
        return;
      }
      // Mensagem única de propósito: dizer se foi o e-mail ou a senha permitiria
      // descobrir quem tem conta na plataforma.
      setErro('E-mail ou senha incorretos.');
    } finally {
      setEnviando(false);
    }
  };

  /** Ponto único de entrada do login social. */
  const handleLoginSocial = async (provedor: ProvedorSocial) => {
    setErro('');
    try {
      await entrarComProvider(provedor);
    } catch {
      setErro('Não foi possível entrar com esse provedor. Tente de novo.');
    }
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
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          icon={<MailIcon />}
          required
          maxLength={EMAIL_MAX_LENGTH}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <PasswordField
          name="senha"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        <div className={form.forgotRow}>
          <Link to="/esqueci-senha" className={form.link}>
            Esqueci minha senha
          </Link>
        </div>

        {erro && (
          <p className={form.erro} role="alert">
            {erro}
          </p>
        )}

        <Button type="submit" compact disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Button>

        <Divider label="ou" />

        <GoogleButton onClick={() => void handleLoginSocial('google')} disabled={enviando} />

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
