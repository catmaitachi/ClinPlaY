import { useState } from 'react';
import { ApiError } from '../../../lib/api';
import { desabilitarConta, sair } from '../../auth/api';

/**
 * Desabilitar a própria conta, com a confirmação que o ato pede.
 *
 * A confirmação é INLINE, na própria linha da zona de risco, e não um diálogo modal:
 * modal cobre justamente o texto que explica o prazo e o que dá para desfazer, que é o
 * que a pessoa precisa reler antes de decidir. É a mesma escolha da exclusão de conselho
 * descrita no CLAUDE.md, pelo mesmo motivo.
 *
 * **A ordem do envio importa, e ela é uma só:** desabilita no servidor, e só então encerra
 * a sessão. Na ordem inversa, o `signOut` derruba o token que a requisição precisa e a
 * conta continuaria ativa com a pessoa convencida de que a desativou — o pior desfecho
 * possível para esta tela.
 *
 * Não há `recarregarPerfil` no fim, e a ausência é deliberada: a sessão acabou de morrer,
 * então não existe mais perfil para recarregar, e pedir um faria a tela mostrar o erro de
 * uma requisição que não deveria ter acontecido.
 *
 * Como o `useEditarPerfil`, isola o `try/finally` do envio — ver o comentário de lá.
 */
export function useDesabilitarConta() {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const pedirConfirmacao = () => {
    setErro('');
    setConfirmando(true);
  };

  const cancelar = () => {
    setErro('');
    setConfirmando(false);
  };

  const confirmar = async () => {
    setErro('');
    setEnviando(true);

    try {
      await desabilitarConta();
      await sair();

      /* Recarga completa em vez de `navigate`: a árvore inteira depende do
         `AuthProvider`, e sair dela para a landing, que vive FORA dele, é
         justamente a transição que o roteador não faz sem remontar. Recarregar
         também garante que nada do estado da conta desabilitada sobreviva na
         memória da aba. */
      window.location.assign('/');
    } catch (falha) {
      /* CLI-A11: o responsável por uma clínica passa a posse antes, e a frase do
         servidor diz qual clínica. Os outros erros seguem com a frase genérica. */
      setErro(
        falha instanceof ApiError && falha.codigo === 'RESPONSAVEL_POR_CLINICA'
          ? falha.message
          : 'Não foi possível desabilitar a conta. Tente de novo em instantes.',
      );
    } finally {
      setEnviando(false);
    }
  };

  return { confirmando, erro, enviando, pedirConfirmacao, cancelar, confirmar };
}

/** O que a zona de risco recebe para desenhar o botão e a confirmação. */
export type DesabilitacaoDeConta = ReturnType<typeof useDesabilitarConta>;
