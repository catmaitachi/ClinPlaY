import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { CalendarIcon, MailIcon, PhoneIcon, UserIcon } from '../../../../components/ui/icons';
import { guardarAvatarPendente } from '../../avatarPendente';
import { guardarEmailPendente } from '../../emailPendente';
import { useAdminUnlock } from '../../hooks/useAdminUnlock';
import { useConselhos } from '../../hooks/useConselhos';
import {
  DATA_NASCIMENTO_MAX_LENGTH,
  DATA_NASCIMENTO_PATTERN,
  EMAIL_MAX_LENGTH,
  NOME_MAX_LENGTH,
  TELEFONE_MAX_LENGTH,
  TELEFONE_PATTERN,
  formatarDataNascimento,
  formatarTelefone,
} from '../../utils/masks';
import { SENHA_MAX_LENGTH, SENHA_MIN_LENGTH, SENHA_PATTERN } from '../../utils/senha';
import { AceiteDoTermo } from '../AceiteDoTermo';
import { AvatarUpload } from '../AvatarUpload';
import { PasswordRequirements } from '../PasswordRequirements';
import { AdminNotice, ProfessionalFields } from '../ProfessionalFields';
import { RoleTabs } from '../RoleTabs';
import type { Role } from '../../types';
import { PerfilEImagem } from './PerfilEImagem';
import { useCadastroForm } from './useCadastroForm';
import form from '../../styles/authForm.module.css';
import styles from './CadastroForm.module.css';

type CadastroFormProps = {
  /** Bloco acima do formulário (logo e títulos na tela dedicada). */
  cabecalho?: ReactNode;
  /** Bloco abaixo do botão (link "já tem conta"). */
  rodape?: ReactNode;
  /** Rótulo do botão de envio. */
  rotuloEnvio?: string;
  /**
   * Como perfil e foto aparecem no topo do formulário.
   *
   * - `abas`: o `RoleTabs` largo e o avatar abaixo dele. É o da tela dedicada,
   *   onde a coluna é estreita e alta.
   * - `linha`: perfil (dropdown) e foto lado a lado, perfil primeiro. É o do
   *   cartão da landing, que é largo e baixo.
   */
  seletor?: 'abas' | 'linha';
  /**
   * Cadastro de UM papel só, sem a escolha de perfil (17/10/2026): o cartão da
   * landing cadastra fisioterapeuta, e `/paciente` cadastra paciente. O
   * desbloqueio administrativo continua valendo e acrescenta "Administrador".
   */
  papelFixo?: Exclude<Role, 'admin'>;
  className?: string;
};

/**
 * Formulário de cadastro completo: papel, avatar, dados pessoais, credencial e,
 * para fisioterapeuta, os campos de conselho.
 *
 * Vive como componente, e não dentro da página, porque é usado em DOIS lugares:
 * a tela `/cadastro` e a seção de cadastro da landing. Duplicar significaria uma
 * das duas ficar para trás na próxima regra de negócio, e é sempre a que ninguém
 * lembrou de abrir.
 *
 * Usa `features/auth/api` direto, e não `useAuth`. Isso é o que permite montá-lo
 * na landing, que fica fora do `AuthProvider` para não puxar o SDK do Supabase
 * para o pacote inicial. As funções da api não dependem de contexto nenhum.
 */
export function CadastroForm({
  cabecalho,
  rodape,
  rotuloEnvio = 'Finalizar cadastro',
  seletor = 'abas',
  papelFixo,
  className,
}: CadastroFormProps) {
  const {
    role,
    ehFisio,
    etapaAtual,
    direcao,
    nome,
    setNome,
    telefone,
    setTelefone,
    nascimento,
    setNascimento,
    email,
    setEmail,
    senha,
    setSenha,
    cpf,
    setCpf,
    registro,
    setRegistro,
    especialidade,
    setEspecialidade,
    conselhoId,
    setConselhoId,
    erro,
    emailDuplicado,
    enviando,
    senhaFocada,
    setSenhaFocada,
    aceite,
    setAceite,
    trocarPapel,
    voltar,
    handleSubmit,
  } = useCadastroForm(papelFixo);

  const { unlocked } = useAdminUnlock();
  const papeis: Role[] = [
    ...(papelFixo ? [papelFixo] : (['paciente', 'fisio'] as const)),
    ...(unlocked ? (['admin'] as const) : []),
  ];
  const { conselhos, carregando: carregandoConselhos } = useConselhos(ehFisio);

  return (
    <>
      <form
        className={[form.form, className].filter(Boolean).join(' ')}
        onSubmit={handleSubmit}
      >
        {cabecalho}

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

        {ehFisio && (
          <div className={styles.etapas}>
            <span className={styles.etapaBarra} data-feita="true" aria-hidden="true" />
            <span
              className={styles.etapaBarra}
              data-feita={etapaAtual === 2}
              aria-hidden="true"
            />
            <span className={styles.etapaRotulo}>
              {etapaAtual === 1 ? 'Etapa 1 de 2 · seus dados' : 'Etapa 2 de 2 · dados do conselho'}
            </span>
          </div>
        )}

        {/* `key` na etapa: trocar de painel remonta o bloco, e é a remontagem
            que dispara a animação de entrada. `data-direcao` diz de que lado
            ele desliza. */}
        <div className={styles.painelEtapa} key={etapaAtual} data-direcao={direcao}>
          {etapaAtual === 1 ? (
            <>
        {seletor === 'linha' ? (
          <PerfilEImagem
            papel={role}
            aoMudarPapel={trocarPapel}
            papeis={papeis}
            aoEscolherImagem={guardarAvatarPendente}
          />
        ) : (
          <>
            <div className={styles.avatar}>
              <AvatarUpload layout="row" onChange={guardarAvatarPendente} />
            </div>
            {!papelFixo && (
              <RoleTabs
                value={role}
                onChange={trocarPapel}
                showAdmin={unlocked}
                caption="Cadastrar como"
              />
            )}
          </>
        )}

        <div className={styles.gradeWrap}>
          <div className={styles.fields}>
            <div className={styles.longo}>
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

            <div className={styles.longo}>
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

            <div className={styles.curto}>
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
            </div>

            <div className={styles.curto}>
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
            </div>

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

            {role === 'admin' && (
              <div className={styles.spanFull}>
                <AdminNotice />
              </div>
            )}

          </div>
        </div>
            </>
          ) : (
            <div className={styles.profissionais}>
              <ProfessionalFields
                cpf={cpf}
                onCpfChange={setCpf}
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
        </div>

        {emailDuplicado && (
          <div className={form.erro} role="alert">
            Já existe uma conta com <strong>{email}</strong>.{' '}
            {/* ÂNCORA nativa, não `Link`. No cartão da landing "entrar" é trocar
                de aba na mesma página: o `AuthCard` escuta `hashchange`, e `Link`
                navega por `history.pushState`, que NÃO dispara esse evento (a URL
                mudaria e a aba ficaria onde estava, sem erro nenhum no console).
                O `/` na frente é por causa de `/paciente`: de lá, a âncora carrega
                a landing já no login; de dentro dela, continua sendo só o hash. */}
            <a href="/#entrar" className={form.erroLink}>
              Entrar
            </a>{' '}
            ou{' '}
            <Link to="/esqueci-senha" className={form.erroLink}>
              recuperar a senha
            </Link>
            . Se você ainda não confirmou o e-mail, reenviamos o código:{' '}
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

        {/* Só na etapa que cria a conta: o aceite acompanha o botão que o consome
            (RNF09), e o valor segue no metadata para o backend registrar o aceite
            com data e IP (RN14). */}
        {(!ehFisio || etapaAtual === 2) && <AceiteDoTermo aceito={aceite} onChange={setAceite} />}

        {erro && (
          <p className={form.erro} role="alert">
            {erro}
          </p>
        )}

        <div className={styles.acoes}>
          {ehFisio && etapaAtual === 2 && (
            <Button type="button" variant="link" compact onClick={voltar} disabled={enviando}>
              Voltar
            </Button>
          )}

          <Button type="submit" compact disabled={enviando}>
            {enviando
              ? 'Criando conta…'
              : ehFisio && etapaAtual === 1
                ? 'Continuar'
                : rotuloEnvio}
          </Button>
        </div>

        {rodape}
      </form>
    </>
  );
}
