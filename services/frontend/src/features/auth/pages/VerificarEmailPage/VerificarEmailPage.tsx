import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { MailSentIcon } from '../../../../components/ui/icons';
import { useAuth } from '../../useAuth';
import { reenviarCodigo, verificarCodigo } from '../../api';
import { lerEmailPendente, limparEmailPendente } from '../../emailPendente';
import {
  CODIGO_PATTERN,
  CODIGO_TAMANHO,
  SEGUNDOS_PARA_REENVIAR,
} from '../../constants/verificacao';
import form from '../../styles/authForm.module.css';
import styles from './VerificarEmailPage.module.css';

/**
 * Confirmação do e-mail por código de 6 dígitos. Escolhemos código em vez de link
 * porque funciona igual em web e em app nativo, sem depender de deep link.
 */
export function VerificarEmailPage() {
  const { session, emailConfirmado, recarregarPerfil } = useAuth();
  const navigate = useNavigate();

  // Sem sessão nesta etapa, o e-mail vem do que o cadastro (ou o login recusado)
  // guardou. A sessão só tem prioridade em quem chegou aqui já logado.
  const email = session?.user.email ?? lerEmailPendente();
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (emailConfirmado) {
      limparEmailPendente();
      navigate('/dashboard', { replace: true });
    }
  }, [emailConfirmado, navigate]);

  // Sem e-mail não há o que verificar nem para onde reenviar — o Supabase devolveria 400.
  useEffect(() => {
    if (!session && !email) navigate('/login', { replace: true });
  }, [session, email, navigate]);

  useEffect(() => {
    if (espera <= 0) return;
    const id = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [espera]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');
    setAviso('');
    setEnviando(true);

    try {
      await verificarCodigo(email, codigo);
      limparEmailPendente();
      // Espera o perfil ser criado antes de navegar: sair antes deixaria o
      // ProtectedRoute ver `usuario` ainda nulo e desviar para /completar-perfil.
      await recarregarPerfil();
      navigate('/dashboard', { replace: true });
    } catch {
      setErro('Código inválido ou expirado. Confira o e-mail ou peça um novo.');
    } finally {
      setEnviando(false);
    }
  };

  const handleReenviar = async () => {
    setErro('');
    try {
      await reenviarCodigo(email);
      setAviso('Enviamos um novo código.');
      setEspera(SEGUNDOS_PARA_REENVIAR);
    } catch {
      setErro('Não conseguimos reenviar agora. Tente de novo em instantes.');
    }
  };

  const banner = (
    <AuthBanner
      eyebrow="Falta pouco"
      title={
        <>
          Confirme seu e-mail e <em>comece a jogar</em>.
        </>
      }
      subtitle="É assim que garantimos que só você tem acesso ao seu histórico de recuperação."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Verifique seu e-mail</h2>
            <p className={form.subtitle}>
              Digite o código de {CODIGO_TAMANHO} dígitos que enviamos.
            </p>
          </div>
        </div>

        {/* O endereço sai do subtítulo e ganha bloco próprio: é o que a pessoa
            confere antes de ir procurar a mensagem, e num parágrafo corrido um
            e-mail longo quebrava a leitura do texto em volta. */}
        <p className={styles.destino}>
          <MailSentIcon size={18} aria-hidden="true" />
          {email}
        </p>

        <label className={styles.campo} htmlFor="codigo">
          <span className={styles.rotulo}>Código de verificação</span>
          <input
            id="codigo"
            name="codigo"
            className={styles.codigo}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={'0'.repeat(CODIGO_TAMANHO)}
            required
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, CODIGO_TAMANHO))}
            pattern={CODIGO_PATTERN}
            maxLength={CODIGO_TAMANHO}
            title={`Digite os ${CODIGO_TAMANHO} dígitos recebidos por e-mail`}
          />

          {/* Progresso do preenchimento, um traço por dígito. */}
          <span className={styles.marcas} aria-hidden="true">
            {Array.from({ length: CODIGO_TAMANHO }, (_, i) => (
              <span
                key={i}
                className={[styles.marca, i < codigo.length && styles.marcaPreenchida]
                  .filter(Boolean)
                  .join(' ')}
              />
            ))}
          </span>
        </label>

        {erro && (
          <Callout tom="erro" role="alert">
            {erro}
          </Callout>
        )}

        {aviso && (
          <Callout tom="sucesso" role="status">
            {aviso}
          </Callout>
        )}

        <Button type="submit" compact disabled={enviando || codigo.length < CODIGO_TAMANHO}>
          {enviando ? 'Verificando…' : 'Confirmar'}
        </Button>

        <p className={form.footer}>
          Não recebeu?{' '}
          <button type="button" className={form.linkButton} onClick={handleReenviar} disabled={espera > 0}>
            {espera > 0 ? `Reenviar em ${espera}s` : 'Reenviar código'}
          </button>
        </p>
      </form>
    </AuthLayout>
  );
}
