import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, TextField, Button } from '../../../../components/ui';
import { MailIcon } from '../../../../components/ui/icons';
import { recuperarSenha } from '../../api';
import { EMAIL_MAX_LENGTH } from '../../utils';
import form from '../authForm.module.css';

/** Envia o link de redefinição de senha. */
export function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);

    try {
      await recuperarSenha(email);
      setEnviado(true);
    } catch {
      setErro('Não conseguimos enviar agora. Tente de novo em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  const banner = (
    <AuthBanner
      eyebrow="Sem estresse"
      title={
        <>
          Sua sequência <em>continua</em> te esperando.
        </>
      }
      subtitle="Redefina a senha em um minuto e volte de onde parou."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Esqueci minha senha</h2>
            <p className={form.subtitle}>
              Enviaremos um link de redefinição para o seu e-mail.
            </p>
          </div>
        </div>

        {enviado ? (
          // Confirmamos o envio sem dizer se o e-mail existe: informar isso permitiria
          // descobrir quem tem conta na plataforma.
          <p className={form.aviso}>
            Se houver uma conta com <strong>{email}</strong>, o link chegará em instantes.
          </p>
        ) : (
          <>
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

            {erro && (
              <p className={form.erro} role="alert">
                {erro}
              </p>
            )}

            <Button type="submit" compact disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar link'}
            </Button>
          </>
        )}

        <p className={form.footer}>
          Lembrou a senha? <Link to="/login">Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
