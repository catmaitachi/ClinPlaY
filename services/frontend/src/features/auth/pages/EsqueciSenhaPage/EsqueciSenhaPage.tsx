import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { MailIcon, MailSentIcon } from '../../../../components/ui/icons';
import { recuperarSenha } from '../../api';
import { SEGUNDOS_PARA_REENVIAR } from '../../constants/verificacao';
import { EMAIL_MAX_LENGTH } from '../../utils/masks';
import form from '../../styles/authForm.module.css';

/**
 * Pedido de redefinição de senha.
 *
 * Depois de enviar, a tela troca de estado em vez de só mostrar um aviso: quem
 * chegou aqui está esperando um e-mail, e o que ela precisa saber é o que fazer
 * agora (conferir a caixa, esperar, ou reenviar). O formulário sai de cena para
 * não sugerir que falta preencher algo.
 */
export function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);

  /* Contagem para liberar o reenvio. O provedor limita a frequência, e um botão
     sempre ativo só entregaria erro a quem clicasse duas vezes seguidas. */
  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  const enviar = async () => {
    setErro('');
    setEnviando(true);
    try {
      await recuperarSenha(email);
      setEnviado(true);
      setEspera(SEGUNDOS_PARA_REENVIAR);
    } catch {
      setErro('Não conseguimos enviar agora. Tente de novo em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void enviar();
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
            <h2 className={form.title}>
              {enviado ? 'Confira seu e-mail' : 'Esqueci minha senha'}
            </h2>
            <p className={form.subtitle}>
              {enviado
                ? 'O link de redefinição vale por uma hora.'
                : 'Enviaremos um link de redefinição para o seu e-mail.'}
            </p>
          </div>
        </div>

        {enviado ? (
          <>
            {/* Confirmamos o envio sem dizer se o e-mail existe: informar isso
                permitiria descobrir quem tem conta na plataforma. */}
            <Callout tom="sucesso" icone={<MailSentIcon size={18} />} titulo="Link a caminho">
              Se houver uma conta com <strong>{email}</strong>, o link chega em instantes.
              Não esqueça de olhar o spam.
            </Callout>

            {erro && (
              <Callout tom="erro" role="alert">
                {erro}
              </Callout>
            )}

            <Button
              type="button"
              variant="neu"
              compact
              onClick={() => void enviar()}
              disabled={enviando || espera > 0}
            >
              {espera > 0 ? `Reenviar em ${espera}s` : 'Reenviar link'}
            </Button>
          </>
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
              <Callout tom="erro" role="alert">
                {erro}
              </Callout>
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
