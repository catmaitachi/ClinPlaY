import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Divider } from '../../../../components/ui/Divider/Divider';
import { GoogleButton } from '../../../../components/ui/GoogleButton/GoogleButton';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { MailIcon } from '../../../../components/ui/icons';
import { ehEmailNaoConfirmado, entrar, entrarComProvider } from '../../api';
import { guardarEmailPendente } from '../../emailPendente';
import { EMAIL_MAX_LENGTH } from '../../utils/masks';
import type { ProvedorSocial } from '../../types';
import form from '../../styles/authForm.module.css';
import styles from './LoginForm.module.css';

type LoginFormProps = {
  /** Bloco acima do formulário (logo e títulos na tela dedicada). */
  cabecalho?: ReactNode;
  /** Bloco abaixo do botão social (link "criar conta"). */
  rodape?: ReactNode;
  /** Erro vindo de fora, como o que o `/auth/callback` devolve. */
  erroInicial?: string;
  /** Recado vindo de fora que não é erro, como a sessão encerrada em outro aparelho. */
  aviso?: string;
  className?: string;
};

/**
 * Formulário de login: e-mail, senha, recuperação e entrada social.
 *
 * Como o `CadastroForm`, mora em `components/` porque serve à tela `/login` e à
 * seção de cadastro da landing, e fala com `features/auth/api` direto para poder
 * ser montado fora do `AuthProvider`.
 */
export function LoginForm({ cabecalho, rodape, erroInicial = '', aviso = '', className }: LoginFormProps) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(erroInicial);
  const [enviando, setEnviando] = useState(false);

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

  return (
    <form className={[form.form, className].filter(Boolean).join(' ')} onSubmit={handleSubmit}>
      {cabecalho}

      <div className={styles.wrap}>
        <div className={styles.grade}>
          {aviso && !erro && (
            <Callout tom="info" className={styles.aviso}>
              {aviso}
            </Callout>
          )}

          <div className={styles.campo}>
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
          </div>

          <div className={styles.campo}>
            <PasswordField
              name="senha"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>

          <div className={styles.linkSenha}>
            <Link to="/esqueci-senha" className={form.link}>
              Esqueci minha senha
            </Link>
          </div>

          {erro && (
            <p className={`${styles.erro} ${form.erro}`} role="alert">
              {erro}
            </p>
          )}

          <div className={styles.acao}>
            <Button type="submit" compact disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </Button>
          </div>

          <div className={styles.separador}>
            <Divider label="ou" />
          </div>

          <div className={styles.social}>
            <GoogleButton onClick={() => void handleLoginSocial('google')} disabled={enviando}>
              Entrar com Google
            </GoogleButton>
          </div>
        </div>
      </div>

      {rodape}
    </form>
  );
}
