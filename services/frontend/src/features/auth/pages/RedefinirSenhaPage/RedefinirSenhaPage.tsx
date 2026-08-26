import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, PasswordField, Button } from '../../../../components/ui';
import { useAuth } from '../../useAuth';
import { redefinirSenha } from '../../api';
import { PasswordRequirements } from '../../components/PasswordRequirements';
import { SENHA_MAX_LENGTH, SENHA_MIN_LENGTH, SENHA_PATTERN, senhaValida } from '../../utils';
import form from '../authForm.module.css';

/**
 * Destino do link de recuperação. O `detectSessionInUrl` do supabase-js já trocou o
 * token do link por uma sessão quando esta tela monta.
 */
export function RedefinirSenhaPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [senhaFocada, setSenhaFocada] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');

    if (!senhaValida(senha)) {
      setErro('A senha não atende aos requisitos abaixo do campo.');
      return;
    }

    if (senha !== confirmacao) {
      setErro('As senhas não conferem.');
      return;
    }

    setEnviando(true);
    try {
      await redefinirSenha(senha);
      navigate('/dashboard', { replace: true });
    } catch {
      setErro('Não foi possível redefinir. Peça um novo link e tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  const banner = (
    <AuthBanner
      eyebrow="Quase lá"
      title={
        <>
          Uma senha nova, <em>a mesma jornada</em>.
        </>
      }
      subtitle="Escolha algo que só você saiba e siga com sua recuperação."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Criar nova senha</h2>
            <p className={form.subtitle}>Escolha uma senha que atenda aos requisitos.</p>
          </div>
        </div>

        {!loading && !session ? (
          <p className={form.erro} role="alert">
            Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".
          </p>
        ) : (
          <>
            <PasswordField
              label="Nova senha"
              name="senha"
              autoComplete="new-password"
              required
              minLength={SENHA_MIN_LENGTH}
              maxLength={SENHA_MAX_LENGTH}
              pattern={SENHA_PATTERN}
              title="Use ao menos 8 caracteres, uma letra maiúscula e um caractere especial"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              onFocus={() => setSenhaFocada(true)}
              onBlur={() => setSenhaFocada(false)}
            />

            <PasswordRequirements senha={senha} focado={senhaFocada} />

            <PasswordField
              label="Confirmar nova senha"
              name="confirmacao"
              autoComplete="new-password"
              required
              minLength={SENHA_MIN_LENGTH}
              maxLength={SENHA_MAX_LENGTH}
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
            />

            {erro && (
              <p className={form.erro} role="alert">
                {erro}
              </p>
            )}

            <Button type="submit" compact disabled={enviando}>
              {enviando ? 'Salvando…' : 'Salvar senha'}
            </Button>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
