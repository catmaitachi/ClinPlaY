import { perfilDaDemo } from './demo/sessao';
import { marcarSessaoEncerrada } from './sessaoEncerrada';
import { supabase } from './supabase';

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

/** Erro devolvido pela API, com o código estável que o backend define. */
export class ApiError extends Error {
  readonly codigo: string;
  readonly status: number;
  readonly campos?: Record<string, string>;

  constructor(status: number, codigo: string, mensagem: string, campos?: Record<string, string>) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.campos = campos;
  }
}

type Opcoes = Omit<RequestInit, 'body'> & { body?: unknown };

/**
 * Único ponto do app que fala com o Spring. Injeta o `Authorization` a partir da sessão
 * do Supabase, que o `supabase-js` mantém renovada sozinho.
 */
export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const perfil = perfilDaDemo();
  if (perfil) return (await naDemo(perfil, opcoes.method ?? 'GET', caminho, opcoes.body)) as T;

  const resposta = await requisicao(caminho, opcoes);

  if (resposta.status === 204) return undefined as T;

  const conteudo = await resposta.json().catch(() => null);

  if (!resposta.ok) throw erroDe(resposta, conteudo);

  return conteudo as T;
}

/**
 * Pede um ARQUIVO (o contracheque em PDF): a mesma sessão e os mesmos erros de `api`, mas o
 * corpo volta como `Blob`. A recusa continua vindo em JSON, com o código estável de sempre.
 *
 * Na demonstração, a rota responde o endereço de um arquivo de exemplo fixo em `public/`
 * (não há servidor para desenhar o PDF), e é ele que se baixa.
 */
export async function apiArquivo(caminho: string): Promise<Blob> {
  const perfil = perfilDaDemo();
  if (perfil) {
    const { arquivo } = (await naDemo(perfil, 'GET', caminho)) as { arquivo: string };
    return (await fetch(arquivo)).blob();
  }

  const resposta = await requisicao(caminho, {});

  if (!resposta.ok) throw erroDe(resposta, await resposta.json().catch(() => null));

  return resposta.blob();
}

/* Na demonstração (spec/frontend/demo.md, F11) a resposta vem da API de demonstração,
   carregada só aqui e só então: quem não abre a demo não baixa nada dela. As telas não
   sabem a diferença. */
async function naDemo(perfil: string, metodo: string, caminho: string, body?: unknown) {
  const { responderNaDemo, ErroDaDemo } = await import('./demo/cliente');
  try {
    return await responderNaDemo(perfil, metodo, caminho, body);
  } catch (erro) {
    if (erro instanceof ErroDaDemo) throw new ApiError(erro.status, erro.codigo, erro.message, erro.campos);
    throw erro;
  }
}

async function requisicao(caminho: string, { body, headers, ...opcoes }: Opcoes) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const resposta = await fetch(`${baseUrl}${caminho}`, {
    ...opcoes,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  /* 401 com token é sessão que não existe mais: outro aparelho a encerrou (IDE-15), ou a
     conta foi desabilitada em outro lugar (IDE-13). O `supabase-js` renova o token
     sozinho, então expiração não chega aqui. Sai SÓ deste navegador (`scope: 'local'`,
     porque a sessão no servidor já foi) e volta ao login com o aviso. Recarga completa,
     pelo mesmo motivo do desabilitar: nada da conta derrubada fica na memória da aba. */
  if (resposta.status === 401 && token) {
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    marcarSessaoEncerrada();
    window.location.assign('/#entrar');
    throw new ApiError(401, 'SESSAO_ENCERRADA', 'Sua sessão foi encerrada. Entre de novo.');
  }

  return resposta;
}

function erroDe(resposta: Response, conteudo: { codigo?: string; mensagem?: string; campos?: Record<string, string> } | null) {
  return new ApiError(
    resposta.status,
    conteudo?.codigo ?? 'ERRO_DESCONHECIDO',
    conteudo?.mensagem ?? 'Não foi possível concluir a operação.',
    conteudo?.campos,
  );
}
