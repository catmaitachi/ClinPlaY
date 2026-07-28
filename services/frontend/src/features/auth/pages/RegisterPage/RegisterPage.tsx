import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, TextField, PasswordField, Button } from '../../../../components/ui';
import { UserIcon, IdCardIcon, CalendarIcon, MailIcon } from '../../../../components/ui/icons';
import { RoleTabs } from '../../components/RoleTabs';
import { AvatarUpload } from '../../components/AvatarUpload';
import { ProfessionalFields, AdminNotice } from '../../components/ProfessionalFields';
import { useAdminUnlock } from '../../hooks/useAdminUnlock';
import type { Role } from '../../types';
import form from '../authForm.module.css';
import styles from './RegisterPage.module.css';

/**
 * Tela de cadastro com papéis Paciente / Fisioterapeuta e Administrador oculto
 * (liberado pelo Konami Code). Campos profissionais aparecem para fisio.
 */
export function RegisterPage() {
  const [role, setRole] = useState<Role>('paciente');
  const { unlocked, toastVisible } = useAdminUnlock();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO: enviar cadastro ao backend conforme o papel selecionado.
  };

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

        <AvatarUpload layout="row" />

        <RoleTabs value={role} onChange={setRole} showAdmin={unlocked} caption="Cadastrar como" />

        <div className={styles.fields}>
          <div className={styles.spanFull}>
            <TextField
              label="Nome completo"
              autoComplete="name"
              placeholder="Seu nome"
              icon={<UserIcon />}
            />
          </div>

          <TextField
            label="CPF"
            inputMode="numeric"
            placeholder="000.000.000-00"
            icon={<IdCardIcon />}
          />

          <TextField
            label="Data de nascimento"
            inputMode="numeric"
            placeholder="dd/mm/aaaa"
            icon={<CalendarIcon />}
          />

          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            icon={<MailIcon />}
          />

          <PasswordField autoComplete="new-password" />

          {role === 'fisio' && (
            <div className={styles.spanFull}>
              <ProfessionalFields />
            </div>
          )}

          {role === 'admin' && (
            <div className={styles.spanFull}>
              <AdminNotice />
            </div>
          )}
        </div>

        <Button type="submit" compact>
          Finalizar cadastro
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
