import { criarMundo } from './mundo';
import { hojeLocal } from './regras/dias';
import { criarServidor, ErroDaDemo, type OpcoesDoServidor } from './servidor';

/**
 * O lado do navegador da API de demonstração: um mundo por carga da página, na
 * memória. Recarregar recomeça do zero (spec/frontend/demo.md). Carregado só sob
 * demanda, pelo `lib/api`, quando há um perfil de demo ativo.
 */

/** Quem cada perfil público ou de desenvolvimento é, no mundo da demo. */
const PESSOA_DO_PERFIL: Record<string, string> = {
  paciente: 'marina',
  profissional: 'rafael',
  // A conta com termo pendente é a Marina: aceito o termo, o painel dela abre com dados.
  'aceite-pendente': 'marina',
};

/** O estado em que a sessão de um perfil começa, quando não é o padrão. Acompanha o `perfis.ts` da sessão. */
const OPCOES_DO_PERFIL: Record<string, OpcoesDoServidor> = {
  'aceite-pendente': { aceitesPendentes: ['CONSENTIMENTO_SAUDE'] },
};

let atual: { perfil: string; responder: ReturnType<typeof criarServidor> } | null = null;

function servidorPara(perfil: string) {
  if (!atual || atual.perfil !== perfil) {
    atual = {
      perfil,
      responder: criarServidor(criarMundo(hojeLocal()), PESSOA_DO_PERFIL[perfil] ?? perfil, OPCOES_DO_PERFIL[perfil]),
    };
  }
  return atual.responder;
}

/** Uma pausa curta, como a de uma rede rápida: os estados de carregamento das telas também aparecem na demo. */
const esperar = () => new Promise((resolve) => setTimeout(resolve, 90));

export { ErroDaDemo };

/** Responde como a API responderia; recusa com `ErroDaDemo`, que o `lib/api` traduz em `ApiError`. */
export async function responderNaDemo(perfil: string, metodo: string, caminho: string, corpo?: unknown): Promise<unknown> {
  await esperar();
  // Uma cópia, como se tivesse passado pela rede: a tela nunca segura uma referência ao "banco".
  const resposta = servidorPara(perfil)({ metodo, caminho, corpo });
  return resposta === undefined || resposta === null ? undefined : structuredClone(resposta);
}
