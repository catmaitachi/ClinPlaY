import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Logo, TextField, Button } from '../../../../components/ui';
import { UserIcon, PhoneIcon, CalendarIcon } from '../../../../components/ui/icons';
import { RoleTabs } from '../../components/RoleTabs';
import { ProfessionalFields, AdminNotice } from '../../components/ProfessionalFields';
import { AvatarUpload } from '../../components/AvatarUpload';
import { useAuth } from '../../useAuth';
import { useAdminUnlock } from '../../hooks/useAdminUnlock';
import { useConselhos } from '../../hooks/useConselhos';
import { ApiError, avatarEmAltaResolucao, enviarAvatar } from '../../../../lib';
import { PAPEL_POR_ROLE, type Role } from '../../types';
import {
  formatarTelefone,
  formatarDataNascimento,
  dataParaISO,
  isoParaData,
  TELEFONE_PATTERN,
  TELEFONE_MAX_LENGTH,
  DATA_NASCIMENTO_PATTERN,
  DATA_NASCIMENTO_MAX_LENGTH,
  NOME_MAX_LENGTH,
} from '../../utils';
import form from '../authForm.module.css';
import styles from '../RegisterPage/RegisterPage.module.css';

/** Lê o primeiro campo preenchido do `user_metadata`, sem confiar no tipo do que veio. */
function doMetadata(metadata: Record<string, unknown> | undefined, ...campos: string[]): string {
  for (const campo of campos) {
    const valor = metadata?.[campo];
    if (typeof valor === 'string' && valor.trim() !== '') return valor;
  }
  return '';
}

/**
 * Tela para quem tem sessão mas ainda não tem perfil — na prática, quem entrou por um
 * provedor OAuth, que não passa pelo formulário de cadastro e por isso não traz telefone
 * nem data de nascimento.
 *
 * <p>Quem veio do cadastro normal **não deve chegar aqui**: os dados já foram digitados
 * e viajam no `user_metadata`. Se por algum motivo o provisionamento automático não
 * rodou, esta tela tenta de novo antes de pedir qualquer coisa — repetir o formulário
 * seria redundante.
 */
export function CompletarPerfilPage() {
  const { session, usuario, loading, erroPerfil, criarPerfil, recarregarPerfil } = useAuth();
  const { unlocked, toastVisible } = useAdminUnlock();
  const navigate = useNavigate();

  const metadata = session?.user.user_metadata as Record<string, unknown> | undefined;

  const [role, setRole] = useState<Role>('paciente');
  // O Google devolve `full_name`/`name` e `avatar_url`; reaproveitar poupa digitação e
  // já entrega a foto de perfil.
  const avatarDoProvider = doMetadata(metadata, 'avatar', 'avatar_url', 'picture');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [registro, setRegistro] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [conselhoId, setConselhoId] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [avatarEscolhido, setAvatarEscolhido] = useState<File | null>(null);
  const [tentandoAutomatico, setTentandoAutomatico] = useState(true);

  const { conselhos, carregando: carregandoConselhos } = useConselhos(role === 'fisio');

  // O pré-preenchimento não pode ser feito no `useState`: no primeiro render a sessão
  // ainda é nula e o inicializador só roda uma vez, deixando os campos vazios para
  // sempre. Aqui preenchemos quando o metadata chega, sem pisar no que já foi digitado.
  useEffect(() => {
    if (!metadata) return;
    setNome((atual) => atual || doMetadata(metadata, 'nome', 'full_name', 'name'));
    setTelefone((atual) => atual || formatarTelefone(doMetadata(metadata, 'telefone')));
    setNascimento((atual) => atual || isoParaData(doMetadata(metadata, 'nascimento')));
  }, [metadata]);

  // Uma segunda chance ao provisionamento automático — se os dados do cadastro estão no
  // metadata, não há por que pedir tudo de novo.
  useEffect(() => {
    if (loading || usuario || !session) {
      setTentandoAutomatico(false);
      return;
    }

    let cancelado = false;
    void recarregarPerfil().finally(() => {
      if (!cancelado) setTentandoAutomatico(false);
    });

    return () => {
      cancelado = true;
    };
    // Roda uma vez ao montar: repetir a cada mudança viraria laço com recarregarPerfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');

    const nascimentoISO = dataParaISO(nascimento);
    if (!nascimentoISO) {
      setErro('Informe uma data de nascimento válida (dd/mm/aaaa).');
      return;
    }

    setEnviando(true);
    try {
      // Foto escolhida à mão vence a do provedor. A URL do Google é guardada como está,
      // sem cópia para o nosso bucket.
      let avatar = avatarDoProvider ? avatarEmAltaResolucao(avatarDoProvider) : '';
      if (avatarEscolhido && session) {
        avatar = await enviarAvatar(avatarEscolhido, session.user.id);
      }

      await criarPerfil({
        tipo: PAPEL_POR_ROLE[role],
        nome,
        telefone,
        nascimento: nascimentoISO,
        ...(avatar && { avatar }),
        ...(role === 'fisio' && { registro, especialidade, conselhoId }),
      });
      await recarregarPerfil();
      navigate('/dashboard', { replace: true });
    } catch (falha) {
      setErro(
        falha instanceof ApiError
          ? falha.message
          : 'Não foi possível concluir o cadastro. Tente de novo.',
      );
    } finally {
      setEnviando(false);
    }
  };

  if (loading || tentandoAutomatico) return null;
  if (!session) return <Navigate to="/login" replace />;
  if (usuario) return <Navigate to="/dashboard" replace />;

  const banner = (
    <AuthBanner
      eyebrow="Último passo"
      title={
        <>
          Só faltam <em>seus dados</em> para começar.
        </>
      }
      subtitle="Sua conta já existe; agora montamos seu perfil dentro do ClinPlaY."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Completar perfil</h2>
            <p className={form.subtitle}>Precisamos de alguns dados para liberar seu acesso.</p>
          </div>
        </div>

        {erroPerfil && (
          <p className={form.aviso}>
            Não conseguimos criar seu perfil automaticamente: {erroPerfil}
          </p>
        )}

        <AvatarUpload
          layout="row"
          onChange={setAvatarEscolhido}
          urlAtual={avatarDoProvider || undefined}
        />

        <RoleTabs value={role} onChange={setRole} showAdmin={unlocked} caption="Meu perfil é de" />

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

        {erro && (
          <p className={form.erro} role="alert">
            {erro}
          </p>
        )}

        <Button type="submit" compact disabled={enviando}>
          {enviando ? 'Salvando…' : 'Concluir cadastro'}
        </Button>
      </form>

      <div className={`${form.toast} ${toastVisible ? form.toastVisible : ''}`} role="status">
        🔓 Cadastro administrativo desbloqueado
      </div>
    </AuthLayout>
  );
}
