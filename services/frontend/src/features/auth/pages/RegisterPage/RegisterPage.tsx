import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, TextField, PasswordField, Button } from '../../../../components/ui';
import { UserIcon, PhoneIcon, CalendarIcon, MailIcon } from '../../../../components/ui/icons';
import { RoleTabs } from '../../components/RoleTabs';
import { AvatarUpload } from '../../components/AvatarUpload';
import { ProfessionalFields, AdminNotice } from '../../components/ProfessionalFields';
import { PasswordRequirements } from '../../components/PasswordRequirements';
import { useAuth } from '../../useAuth';
import { emailJaCadastrado } from '../../api';
import { guardarEmailPendente } from '../../emailPendente';
import { guardarAvatarPendente } from '../../avatarPendente';
import { useAdminUnlock } from '../../hooks/useAdminUnlock';
import { useConselhos } from '../../hooks/useConselhos';
import { PAPEL_POR_ROLE, type Role } from '../../types';
import {
  formatarTelefone,
  formatarDataNascimento,
  dataParaISO,
  TELEFONE_PATTERN,
  TELEFONE_MAX_LENGTH,
  DATA_NASCIMENTO_PATTERN,
  DATA_NASCIMENTO_MAX_LENGTH,
  NOME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  SENHA_MIN_LENGTH,
  SENHA_MAX_LENGTH,
  SENHA_PATTERN,
  senhaValida,
} from '../../utils';
import form from '../authForm.module.css';
import styles from './RegisterPage.module.css';

/**
 * Tela de cadastro com papéis Paciente / Fisioterapeuta e Administrador oculto
 * (liberado pelo Konami Code). Campos profissionais aparecem para fisio.
 */
export function RegisterPage() {
  const { session, cadastrar } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<Role>('paciente');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [registro, setRegistro] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [conselhoId, setConselhoId] = useState('');
  const [erro, setErro] = useState('');
  const [emailDuplicado, setEmailDuplicado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [senhaFocada, setSenhaFocada] = useState(false);

  const { unlocked, toastVisible } = useAdminUnlock();
  const { conselhos, carregando: carregandoConselhos } = useConselhos(role === 'fisio');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');
    setEmailDuplicado(false);

    const nascimentoISO = dataParaISO(nascimento);
    if (!nascimentoISO) {
      setErro('Informe uma data de nascimento válida (dd/mm/aaaa).');
      return;
    }

    if (!senhaValida(senha)) {
      setErro('A senha não atende aos requisitos abaixo do campo.');
      return;
    }

    setEnviando(true);
    try {
      // Os dados do perfil viajam no metadata porque, com a confirmação de e-mail
      // ligada, ainda não há sessão: o perfil só nasce depois do código, quando este
      // formulário já não existe. Quem provisiona a partir daí é o AuthContext.
      const resultado = await cadastrar({
        email,
        senha,
        dadosPerfil: {
          tipo: PAPEL_POR_ROLE[role],
          nome,
          telefone,
          nascimento: nascimentoISO,
          ...(role === 'fisio' && { registro, especialidade, conselhoId }),
        },
      });

      // Sem isto, o cadastro de um e-mail já usado seguiria para a verificação e
      // esperaria um código que nunca chega.
      if (emailJaCadastrado(resultado)) {
        setEmailDuplicado(true);
        return;
      }

      // A tela de verificação não terá sessão de onde tirar o e-mail.
      guardarEmailPendente(email);
      navigate('/verificar-email', { replace: true });
    } catch (falha) {
      setErro(
        falha instanceof Error && falha.message.toLowerCase().includes('already')
          ? 'Já existe uma conta com este e-mail.'
          : 'Não foi possível criar a conta. Confira os dados e tente de novo.',
      );
    } finally {
      setEnviando(false);
    }
  };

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

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Criar sua conta</h2>
            <p className={form.subtitle}>Escolha seu perfil e preencha seus dados.</p>
          </div>
        </div>

        <AvatarUpload layout="row" onChange={guardarAvatarPendente} />

        <RoleTabs value={role} onChange={setRole} showAdmin={unlocked} caption="Cadastrar como" />

        <div className={styles.fields}>
          <div className={styles.spanFull}>
            <TextField
              label="Nome completo"
              name="nome"
              autoComplete="name"
              placeholder="Seu nome"
              icon={<UserIcon />}
              required
              maxLength={NOME_MAX_LENGTH}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>

          <TextField
            label="Telefone"
            name="telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(00) 00000-0000"
            icon={<PhoneIcon />}
            required
            value={telefone}
            onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
            pattern={TELEFONE_PATTERN}
            maxLength={TELEFONE_MAX_LENGTH}
            title="Informe DDD e número: (00) 00000-0000"
          />

          <TextField
            label="Data de nascimento"
            name="nascimento"
            inputMode="numeric"
            autoComplete="bday"
            placeholder="dd/mm/aaaa"
            icon={<CalendarIcon />}
            required
            value={nascimento}
            onChange={(e) => setNascimento(formatarDataNascimento(e.target.value))}
            pattern={DATA_NASCIMENTO_PATTERN}
            maxLength={DATA_NASCIMENTO_MAX_LENGTH}
            title="Use o formato dd/mm/aaaa"
          />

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

          <div className={styles.senha}>
            <PasswordField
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
          </div>

          {role === 'fisio' && (
            <div className={styles.spanFull}>
              <ProfessionalFields
                registro={registro}
                onRegistroChange={setRegistro}
                especialidade={especialidade}
                onEspecialidadeChange={setEspecialidade}
                conselhoId={conselhoId}
                onConselhoChange={setConselhoId}
                conselhos={conselhos}
                carregando={carregandoConselhos}
              />
            </div>
          )}

          {role === 'admin' && (
            <div className={styles.spanFull}>
              <AdminNotice />
            </div>
          )}
        </div>

        {emailDuplicado && (
          <div className={form.erro} role="alert">
            Já existe uma conta com <strong>{email}</strong>.{' '}
            <Link to="/login" className={form.erroLink}>
              Entrar
            </Link>{' '}
            ou{' '}
            <Link to="/esqueci-senha" className={form.erroLink}>
              recuperar a senha
            </Link>
            . Se você ainda não confirmou o e-mail, reenviamos o código —{' '}
            <Link
              to="/verificar-email"
              className={form.erroLink}
              onClick={() => guardarEmailPendente(email)}
            >
              digitar código
            </Link>
            .
          </div>
        )}

        {erro && (
          <p className={form.erro} role="alert">
            {erro}
          </p>
        )}

        <Button type="submit" compact disabled={enviando}>
          {enviando ? 'Criando conta…' : 'Finalizar cadastro'}
        </Button>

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
      </form>

      <div className={`${form.toast} ${toastVisible ? form.toastVisible : ''}`} role="status">
        🔓 Cadastro administrativo desbloqueado
      </div>
    </AuthLayout>
  );
}
