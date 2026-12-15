import { AuthError, type Session, type User } from '@supabase/supabase-js';
import { api } from '../../lib/api';
import { VALIDADE_LISTA_DE_APOIO, criarCache } from '../../lib/cache';
import { supabase } from '../../lib/supabase';
import type { Conselho, Papel, Perfil, Preferencias, ProvedorSocial } from './types';

/**
 * Todas as chamadas ao Supabase Auth ficam isoladas aqui — nenhum componente importa
 * `supabase` direto, então trocar de provider de identidade é mudança de um arquivo só.
 */

export type Credenciais = {
  email: string;
  senha: string;
};

export type DadosCadastro = Credenciais & {
  /**
   * Vai para o `user_metadata` do Supabase e é lido no provisionamento depois que o
   * e-mail é confirmado — com a confirmação ligada, o `signUp` não devolve sessão, e
   * sem isso os dados do formulário se perderiam entre as duas telas.
   */
  dadosPerfil?: DadosPerfil;
};

export type DadosPerfil = {
  tipo: Papel;
  nome: string;
  telefone: string;
  /** ISO-8601 (aaaa-mm-dd). */
  nascimento: string;
  avatar?: string;
  registro?: string;
  especialidade?: string;
  conselhoId?: string;
  /** RNF13: com ou sem máscara; o servidor guarda só os dígitos. */
  cpf?: string;
  /**
   * A pessoa marcou que leu e aceita o Termo de Consentimento para dados de saúde
   * (RNF09). Sem isso o servidor recusa o cadastro; com isso ele registra o aceite
   * com data, IP e navegador (RN14) — por isso o campo é obrigatório no tipo: um
   * chamador sem ele criaria um cadastro que o backend devolve com 400.
   */
  aceiteDocumentos: boolean;
};

/**
 * O Supabase recusa o login de quem não confirmou o e-mail com o código
 * `email_not_confirmed`. Não é credencial errada — a UI deve mandar para a verificação
 * em vez de acusar senha incorreta.
 */
export function ehEmailNaoConfirmado(erro: unknown): boolean {
  if (!(erro instanceof AuthError)) return false;
  return erro.code === 'email_not_confirmed' || /email not confirmed/i.test(erro.message);
}

export async function entrar({ email, senha }: Credenciais) {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
}

/**
 * O Supabase não devolve erro quando o e-mail já tem conta — para não permitir que
 * alguém descubra quem está cadastrado, ele responde "sucesso" com um usuário forjado,
 * sem sessão e com `identities` vazio. Esse vazio é o único sinal confiável.
 */
export function emailJaCadastrado(resultado: { user: User | null; session: Session | null }) {
  return resultado.session === null && (resultado.user?.identities?.length ?? 0) === 0;
}

export async function cadastrar({ email, senha, dadosPerfil }: DadosCadastro) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    ...(dadosPerfil && { options: { data: dadosPerfil } }),
  });
  if (error) throw error;
  return data;
}

/**
 * Confirma o e-mail com o código de 6 dígitos. Optamos por código em vez de link porque
 * funciona igual em web e em app nativo, sem depender de deep link.
 */
export async function verificarCodigo(email: string, codigo: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: 'signup' });
  if (error) throw error;
}

export async function reenviarCodigo(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw error;
}

export async function entrarComProvider(provedor: ProvedorSocial) {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: provedor,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      // Sem `profile` o Google devolve só nome e e-mail — nada de `picture`, e o perfil
      // nasce sem foto. O escopo precisa ser pedido explicitamente.
      scopes: 'openid email profile',
    },
  });
  if (error) throw error;
}

export async function recuperarSenha(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });
  if (error) throw error;
}

export async function redefinirSenha(novaSenha: string) {
  const { error } = await supabase.auth.updateUser({ password: novaSenha });
  if (error) throw error;
}

export async function sair() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Provisiona o perfil no ClinPlaY. Idempotente: repetir devolve o perfil existente. */
export function criarPerfil(dados: DadosPerfil) {
  return api<Perfil>('/api/perfil', { method: 'POST', body: dados });
}

export function buscarPerfil() {
  return api<Perfil>('/api/me');
}

/**
 * A lista de conselhos, com CACHE.
 *
 * Ela tem três chamadores (o cadastro, o completar perfil e a edição de dados
 * profissionais do perfil) e cada um a pede a cada montagem: no cartão da landing,
 * alternar entre "paciente" e "fisioterapeuta" disparava uma requisição por
 * clique. E é uma lista com uma linha por região do país, que muda por ato de
 * administrador.
 *
 * A invalidação é de quem ESCREVE: `features/admin/api` a chama depois de criar,
 * editar ou excluir. O prazo é a rede de segurança para o que muda em outro lugar.
 */
const cacheConselhos = criarCache(
  () => api<Conselho[]>('/api/conselhos'),
  VALIDADE_LISTA_DE_APOIO,
);

export function listarConselhos() {
  return cacheConselhos.ler();
}

/** Chamado pelas escritas do admin. Ver `features/admin/api`. */
export function invalidarConselhos() {
  cacheConselhos.invalidar();
}

const PAPEIS: readonly Papel[] = ['PACIENTE', 'FISIOTERAPEUTA', 'ADMINISTRADOR'];

function texto(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() !== '' ? valor : undefined;
}

/**
 * Monta os dados de provisionamento a partir do `user_metadata` gravado no signup.
 *
 * <p>Necessário porque, com a confirmação de e-mail ligada, o `signUp` não devolve
 * sessão: o perfil só pode ser criado depois que o usuário digita o código, quando o
 * formulário original já não existe mais. Devolve `null` se faltar algo — aí a UI pede
 * os dados de novo em `/completar-perfil`.
 */
export function dadosPerfilDoMetadata(metadata: Record<string, unknown>): DadosPerfil | null {
  const tipo = texto(metadata.tipo) as Papel | undefined;
  const nome = texto(metadata.nome);
  const telefone = texto(metadata.telefone);
  const nascimento = texto(metadata.nascimento);
  /* Sem o aceite no metadata (cadastros antigos, OAuth), o provisionamento automático
     não roda: a pessoa cai em `/completar-perfil`, que tem a caixa do termo. */
  const aceiteDocumentos = metadata.aceiteDocumentos === true;

  if (!tipo || !PAPEIS.includes(tipo) || !nome || !telefone || !nascimento || !aceiteDocumentos) {
    return null;
  }

  if (tipo !== 'FISIOTERAPEUTA') {
    return { tipo, nome, telefone, nascimento, avatar: texto(metadata.avatar), aceiteDocumentos };
  }

  const registro = texto(metadata.registro);
  const especialidade = texto(metadata.especialidade);
  const conselhoId = texto(metadata.conselhoId);
  /* Cadastro feito antes de o CPF ser pedido (RNF13) não o tem: devolver `null` leva a
     pessoa ao completar perfil, que pede o número, em vez de um POST que o servidor recusa. */
  const cpf = texto(metadata.cpf);
  if (!registro || !especialidade || !conselhoId || !cpf) return null;

  return {
    tipo,
    nome,
    telefone,
    nascimento,
    avatar: texto(metadata.avatar),
    registro,
    especialidade,
    conselhoId,
    cpf,
    aceiteDocumentos,
  };
}

/** Registro profissional do fisioterapeuta e o CPF (RNF13). Os quatro andam juntos: ver o campo abaixo. */
export type DadosProfissionaisRequest = {
  registro: string;
  especialidade: string;
  conselhoId: string;
  cpf: string;
};

export type AtualizarPerfilRequest = {
  nome: string;
  telefone: string;
  nascimento: string;
  avatar?: string;
  /**
   * O ÚNICO campo opcional do endpoint, e a exceção declarada à regra de que ele
   * substitui e não faz merge: presente, troca os três de uma vez; ausente, não toca em
   * nada. Registro, especialidade e conselho são `not null` no banco (ausente não pode
   * significar apagar), e exigi-los em todo PUT obrigaria um paciente a mandar campos que
   * ele não tem.
   *
   * É o que mantém os dois modos de edição do perfil independentes — salvar o telefone
   * não pode mexer na credencial profissional, e salvar a credencial não pode desfazer um
   * telefone que a pessoa acabou de digitar e ainda não salvou.
   */
  dadosProfissionais?: DadosProfissionaisRequest;
};

export function atualizarPerfil(dados: AtualizarPerfilRequest) {
  return api<Perfil>('/api/me', { method: 'PUT', body: dados });
}

/**
 * Desabilita a própria conta. Não é exclusão, e o verbo diz isso: `POST`, porque a conta
 * continua existindo e reativável até o coletor apagá-la no fim do prazo de retenção.
 *
 * Quem chama é responsável por encerrar a sessão em seguida — a resposta apenas confirma
 * o novo estado, e uma sessão aberta de conta desabilitada contradiz o ato que a pessoa
 * acabou de praticar.
 */
export function desabilitarConta() {
  return api<Perfil>('/api/me/desabilitar', { method: 'POST' });
}

/** Volta atrás enquanto o prazo de retenção não venceu. */
export function reativarConta() {
  return api<Perfil>('/api/me/reativar', { method: 'POST' });
}

/**
 * Troca o conjunto INTEIRO de preferências: os quatro campos são obrigatórios.
 *
 * Endpoint próprio, e não um bloco no `PUT /api/me`, porque preferência se aplica no
 * clique e não ao fim de um formulário — e porque aquele endpoint declara
 * `dadosProfissionais` como o único campo opcional dele.
 */
export function atualizarPreferencias(preferencias: Preferencias) {
  return api<Preferencias>('/api/me/preferencias', { method: 'PUT', body: preferencias });
}
