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
export async function api<T>(caminho: string, { body, headers, ...opcoes }: Opcoes = {}): Promise<T> {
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

  if (resposta.status === 204) return undefined as T;

  const conteudo = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new ApiError(
      resposta.status,
      conteudo?.codigo ?? 'ERRO_DESCONHECIDO',
      conteudo?.mensagem ?? 'Não foi possível concluir a operação.',
      conteudo?.campos,
    );
  }

  return conteudo as T;
}
