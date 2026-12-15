import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { UserIcon, PhoneIcon, CalendarIcon } from '../../../../components/ui/icons';
import { AceiteDoTermo } from '../../components/AceiteDoTermo';
import { RoleTabs } from '../../components/RoleTabs';
import { ProfessionalFields, AdminNotice } from '../../components/ProfessionalFields';
import { AvatarUpload } from '../../components/AvatarUpload';
import { useAuth } from '../../useAuth';
import { useAdminUnlock } from '../../hooks/useAdminUnlock';
import { useConselhos } from '../../hooks/useConselhos';
import { ApiError } from '../../../../lib/api';
import { avatarEmAltaResolucao, enviarAvatar } from '../../../../lib/storage';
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
} from '../../utils/masks';
import form from '../../styles/authForm.module.css';
import styles from '../../components/CadastroForm/CadastroForm.module.css';

/** Lê o primeiro campo preenchido do `user_metadata`, sem confiar no tipo do que veio. */
function doMetadata(metadata: Record<string, unknown> | undefined, ...campos: string[]): string {
  for (const campo of campos) {
    const valor = metadata?.[campo];
    if (typeof valor === 'string' && valor.trim() !== '') return valor;
  }
  return '';
}

/**
 * O papel escolhido no cadastro, como ele viaja no `user_metadata`. `ADMINISTRADOR` só
 * vale com o desbloqueio ativo: sem ele a aba nem aparece, e o formulário enviaria um
 * papel que a pessoa não vê selecionado.
 */
function papelDoMetadata(metadata: Record<string, unknown> | undefined, unlocked: boolean): Role {
  const tipo = doMetadata(metadata, 'tipo');
  if (tipo === 'FISIOTERAPEUTA') return 'fisio';
  if (tipo === 'ADMINISTRADOR' && unlocked) return 'admin';
  return 'paciente';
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
  const { unlocked } = useAdminUnlock();
  const navigate = useNavigate();

  const metadata = session?.user.user_metadata as Record<string, unknown> | undefined;

  // O Google devolve `full_name`/`name` e `avatar_url`; reaproveitar poupa digitação e
  // já entrega a foto de perfil.
  const avatarDoProvider = doMetadata(metadata, 'avatar', 'avatar_url', 'picture');
  /* Campos "sujos": `null` enquanto ninguém digitou, e o que aparece na tela é o
     digitado OU o que veio do provedor. O comentário que morava logo abaixo
     dizia, com razão, que o pré-preenchimento não cabia no `useState`: a sessão
     é nula no primeiro render e o inicializador só roda uma vez. A conclusão
     errada era plantar o metadata no estado por um efeito, o que gasta um render
     inteiro para corrigir um estado que nasceu errado. Derivado aqui, o valor já
     nasce certo, e o que o usuário digita continua ganhando do provedor.

     O papel e os dados de conselho seguem a mesma regra. Quem se cadastrou como
     fisioterapeuta e caiu aqui (o provisionamento automático não rodou) encontra
     a aba e os campos que já tinha preenchido; nascer em "Paciente" fazia a conta
     ser criada com o papel errado por quem só confirmasse a tela. */
  const [roleEscolhido, setRoleEscolhido] = useState<Role | null>(null);
  const [nomeDigitado, setNomeDigitado] = useState<string | null>(null);
  const [telefoneDigitado, setTelefoneDigitado] = useState<string | null>(null);
  const [nascimentoDigitado, setNascimentoDigitado] = useState<string | null>(null);
  const [cpfDigitado, setCpfDigitado] = useState<string | null>(null);
  const [registroDigitado, setRegistroDigitado] = useState<string | null>(null);
  const [especialidadeDigitada, setEspecialidadeDigitada] = useState<string | null>(null);
  const [conselhoEscolhido, setConselhoEscolhido] = useState<string | null>(null);

  const role = roleEscolhido ?? papelDoMetadata(metadata, unlocked);
  const nome = nomeDigitado ?? doMetadata(metadata, 'nome', 'full_name', 'name');
  const telefone = telefoneDigitado ?? formatarTelefone(doMetadata(metadata, 'telefone'));
  const nascimento = nascimentoDigitado ?? isoParaData(doMetadata(metadata, 'nascimento'));
  const cpf = cpfDigitado ?? doMetadata(metadata, 'cpf');
  const registro = registroDigitado ?? doMetadata(metadata, 'registro');
  const especialidade = especialidadeDigitada ?? doMetadata(metadata, 'especialidade');
  const conselhoId = conselhoEscolhido ?? doMetadata(metadata, 'conselhoId');
  /* Quem chega aqui não passou pela caixa do cadastro (OAuth, ou metadata sem o
     aceite): o termo é cobrado agora, antes de o perfil existir (RNF09). */
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [avatarEscolhido, setAvatarEscolhido] = useState<File | null>(null);
  /* Só há segunda chance a tentar se, ao montar, ainda não há perfil e a sessão
     existe. O efeito abaixo roda com deps vazias e enxerga exatamente estes
     mesmos valores, então decidir aqui é decidir na mesma informação, um render
     antes. */
  const [tentandoAutomatico, setTentandoAutomatico] = useState(
    () => !loading && !usuario && !!session,
  );

  const { conselhos, carregando: carregandoConselhos } = useConselhos(role === 'fisio');

  // Uma segunda chance ao provisionamento automático — se os dados do cadastro estão no
  // metadata, não há por que pedir tudo de novo.
  useEffect(() => {
    if (loading || usuario || !session) return;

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
        aceiteDocumentos: aceite,
        ...(avatar && { avatar }),
        ...(role === 'fisio' && { cpf, registro, especialidade, conselhoId }),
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
  if (!session) return <Navigate to="/#entrar" replace />;
  if (usuario) return <Navigate to="/dashboard" replace />;


  return (
    <AuthLayout>
      <form className={form.form} onSubmit={handleSubmit}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Completar perfil</h2>
            <p className={form.subtitle}>Precisamos de alguns dados para liberar seu acesso.</p>
          </div>
        </div>

        {/* Aviso do desbloqueio: NO FLUXO, no topo do formulário, e não
            flutuando por cima dele. Ele explica por que "Administrador" apareceu
            na escolha de perfil logo abaixo, e aviso que cobre o campo que ele
            comenta não ajuda ninguém.
            Vem depois do cabeçalho, e não antes: um recado sobre um campo não
            pode chegar antes do título que diz em que tela a pessoa está.
            E fica enquanto o desbloqueio durar, em vez de sumir sozinho: um
            bloco no fluxo que desaparece derruba o formulário alguns pixels no
            meio do preenchimento, e essa troca sairia pior que o problema
            original. O respiro vem do `gap` do próprio `.form`. */}
        {unlocked && (
          <Callout tom="sucesso" icone="🔓" role="status" centralizado>
            Cadastro administrativo desbloqueado.
          </Callout>
        )}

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

        <RoleTabs
          value={role}
          onChange={setRoleEscolhido}
          showAdmin={unlocked}
          caption="Meu perfil é de"
        />

        {/* `gradeWrap` é o container de consulta da grade: sem ele o
            `@container` de CadastroForm.module.css nunca casa e os campos ficam
            todos em uma coluna só. */}
        <div className={styles.gradeWrap}>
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
                onChange={(e) => setNomeDigitado(e.target.value)}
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
              onChange={(e) => setTelefoneDigitado(formatarTelefone(e.target.value))}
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
              onChange={(e) => setNascimentoDigitado(formatarDataNascimento(e.target.value))}
              pattern={DATA_NASCIMENTO_PATTERN}
              maxLength={DATA_NASCIMENTO_MAX_LENGTH}
              title="Use o formato dd/mm/aaaa"
            />

            {role === 'fisio' && (
              <div className={styles.spanFull}>
                <ProfessionalFields
                  cpf={cpf}
                  onCpfChange={setCpfDigitado}
                  registro={registro}
                  onRegistroChange={setRegistroDigitado}
                  especialidade={especialidade}
                  onEspecialidadeChange={setEspecialidadeDigitada}
                  conselhoId={conselhoId}
                  onConselhoChange={setConselhoEscolhido}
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
        </div>

        <AceiteDoTermo aceito={aceite} onChange={setAceite} />

        {erro && (
          <p className={form.erro} role="alert">
            {erro}
          </p>
        )}

        <Button type="submit" compact disabled={enviando}>
          {enviando ? 'Salvando…' : 'Concluir cadastro'}
        </Button>
      </form>
    </AuthLayout>
  );
}
