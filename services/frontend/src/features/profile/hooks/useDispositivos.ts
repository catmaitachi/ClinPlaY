import { useState } from 'react';
import { useAcao } from '../../../hooks/useAcao';
import { useConsulta } from '../../../hooks/useConsulta';
import { ApiError, api } from '../../../lib/api';
import type { DispositivoConectado } from '../dispositivos';

const CAMINHO = '/api/me/dispositivos';

function mensagem(erro: unknown) {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Tente de novo em instantes.';
}

/**
 * Os aparelhos conectados à conta (IDE-14) e os dois gestos sobre eles: encerrar um, com
 * a confirmação na própria linha, e encerrar todos os outros, com diálogo.
 *
 * A confirmação de um aparelho é inline pela regra das listas do painel ("ação de linha
 * abre na linha"): o diálogo cobriria justamente o nome e o último acesso que a pessoa
 * precisa reler para ter certeza de que aquele não é o dela. O "todos os outros" leva
 * diálogo porque age sobre a lista inteira, e a frase da consequência precisa de espaço.
 *
 * Encerrar este aparelho não existe aqui (o servidor responde 409): é o "Sair da conta"
 * da zona de risco, que também limpa a sessão guardada no navegador.
 */
export function useDispositivos() {
  const lista = useConsulta<DispositivoConectado[]>(CAMINHO, mensagem);
  const acao = useAcao(mensagem);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [todosAberto, setTodosAberto] = useState(false);

  async function encerrar(id: string) {
    const r = await acao.executar(() => api<void>(`${CAMINHO}/${id}`, { method: 'DELETE' }), 'Aparelho desconectado.');
    if (r.ok) {
      setConfirmando(null);
      lista.recarregar();
    }
  }

  async function encerrarOutros() {
    const r = await acao.executar(
      () => api<{ encerradas: number }>(`${CAMINHO}/encerrar-outros`, { method: 'POST' }),
      'Os outros aparelhos foram desconectados.',
    );
    if (r.ok) {
      setTodosAberto(false);
      lista.recarregar();
    }
  }

  return {
    lista,
    acao,
    confirmando,
    pedirConfirmacao: (id: string) => { acao.limpar(); setConfirmando(id); },
    cancelar: () => { acao.limpar(); setConfirmando(null); },
    encerrar,
    todosAberto,
    abrirTodos: () => { acao.limpar(); setTodosAberto(true); },
    fecharTodos: () => setTodosAberto(false),
    encerrarOutros,
  };
}

export type Dispositivos = ReturnType<typeof useDispositivos>;
