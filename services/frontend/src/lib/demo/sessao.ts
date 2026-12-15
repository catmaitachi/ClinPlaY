/**
 * Quem a demonstração está mostrando (spec/frontend/demo.md, "Entrada e saída").
 *
 * `?demo=<perfil>` em qualquer URL entra naquele perfil sem conta: `paciente` e
 * `profissional` são públicos (é o que a landing oferece); os perfis de estado
 * da conta (`admin`, `em-analise`, `desabilitada`, `aceite-pendente`) existem só no `vite dev`, para
 * a equipe ver essas telas. `?demo=sair` volta ao normal. A escolha fica no
 * `sessionStorage`, então vale para a aba e sobrevive aos redirecionamentos do
 * `ProtectedRoute`, que descartam a query.
 *
 * Com um perfil ativo, `lib/api` responde pela API de demonstração e o cliente
 * do Supabase nasce sem ler a sessão real da aba: nada sai para a rede e nada
 * grava na conta de quem estiver logado.
 */
const CHAVE = 'clinplay:demo';
const SAIR = 'sair';

export const PERFIS_PUBLICOS = ['paciente', 'profissional'] as const;
export type PerfilPublico = (typeof PERFIS_PUBLICOS)[number];

function permitido(nome: string): boolean {
  return (PERFIS_PUBLICOS as readonly string[]).includes(nome) || import.meta.env.DEV;
}

export function perfilDaDemo(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const pedido = new URLSearchParams(window.location.search).get('demo');
    if (pedido === SAIR) sessionStorage.removeItem(CHAVE);
    else if (pedido && permitido(pedido)) sessionStorage.setItem(CHAVE, pedido);
    const atual = sessionStorage.getItem(CHAVE);
    return atual && permitido(atual) ? atual : null;
  } catch {
    return null;
  }
}

/** O endereço que entra na demo como `perfil`, já na tela inicial dele. */
export function entradaDaDemo(perfil: string): string {
  return `/dashboard?demo=${encodeURIComponent(perfil)}`;
}

export const SAIDA_DA_DEMO = `/?demo=${SAIR}`;
