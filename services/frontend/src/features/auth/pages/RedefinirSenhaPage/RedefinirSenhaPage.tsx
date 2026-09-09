import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { ClockIcon } from '../../../../components/ui/icons';
import { redefinirSenha } from '../../api';
import { PasswordRequirements } from '../../components/PasswordRequirements';
import { useAuth } from '../../useAuth';
import { SENHA_MAX_LENGTH, SENHA_MIN_LENGTH, SENHA_PATTERN, senhaValida } from '../../utils/senha';
import form from '../../styles/authForm.module.css';

/**
 * Destino do link de recuperação. O `detectSessionInUrl` do supabase-js já trocou
 * o token do link por uma sessão quando esta tela monta.
 *
 * Sem sessão, o link expirou ou já foi usado. Esse caso ganha a tela inteira,
 * com a saída à mão: um aviso vermelho acima de um formulário que não vai
 * funcionar deixaria a pessoa preenchendo campos para nada.
 */
export function RedefinirSenhaPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [senhaFocada, setSenhaFocada] = useState(false);

  const linkInvalido = !loading && !session;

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


  const cabecalho = (
    <div className={form.header}>
      <Logo size={40} />
      <div className={form.heading}>
        <h2 className={form.title}>{linkInvalido ? 'Link expirado' : 'Criar nova senha'}</h2>
        <p className={form.subtitle}>
          {linkInvalido
            ? 'Links de redefinição valem por uma hora e servem uma vez só.'
            : 'Escolha uma senha que atenda aos requisitos.'}
        </p>
      </div>
    </div>
  );

  if (linkInvalido) {
    return (
      <AuthLayout>
        <div className={form.form}>
          {cabecalho}

          <Callout tom="aviso" icone={<ClockIcon size={18} />} titulo="Este link não vale mais">
            Ele expirou ou já foi usado. Peça um novo e conclua a troca pela mensagem mais
            recente, que é sempre a única válida.
          </Callout>

          <ButtonLink to="/esqueci-senha" variant="primary" compact>
            Pedir um novo link
          </ButtonLink>

          <p className={form.footer}>
            Lembrou a senha? <Link to="/#entrar">Entrar</Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form className={form.form} onSubmit={handleSubmit}>
        {cabecalho}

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
          <Callout tom="erro" role="alert">
            {erro}
          </Callout>
        )}

        <Button type="submit" compact disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar senha'}
        </Button>
      </form>
    </AuthLayout>
  );
}
