import { useState } from 'react';
import { atualizarPreferencias } from '../../auth/api';
import type { Preferencias } from '../../auth/types';

/**
 * Troca de preferências de apresentação, uma por vez.
 *
 * **Não há botão de salvar, e é decisão.** Preferência de acessibilidade se confere
 * OLHANDO o resultado: quem aumenta a fonte precisa ver a página crescer para saber se
 * era esse o tamanho que queria. Um formulário com "Salvar" no fim obrigaria a escolher
 * às cegas, confirmar, e só então descobrir. Por isso cada troca envia sozinha.
 *
 * Como o endpoint SUBSTITUI o conjunto inteiro, cada envio manda os quatro campos, com o
 * que mudou por cima do que já valia. Mandar só o campo alterado apagaria os outros três.
 *
 * O valor mostrado sai do PERFIL, nunca de um estado local espelhado: quem grava o
 * resultado é o `aplicarPreferencias` do contexto, a partir do que o servidor respondeu.
 * Um espelho aqui seria a segunda fonte de verdade, e ela divergiria na primeira falha de
 * rede — a tela mostraria a escolha aplicada e o servidor teria a anterior.
 *
 * Como o `useEditarPerfil`, isola o `try/finally` do envio — ver o comentário de lá.
 */
export function usePreferencias(
  preferencias: Preferencias,
  aplicar: (preferencias: Preferencias) => void,
) {
  const [erro, setErro] = useState('');
  /* Qual campo está no ar, e não um booleano: com um só, mexer no contraste
     desabilitaria também o seletor de fonte, que não tem nada com isso. */
  const [salvando, setSalvando] = useState<keyof Preferencias | null>(null);

  const trocar = async <C extends keyof Preferencias>(campo: C, valor: Preferencias[C]) => {
    setErro('');
    setSalvando(campo);

    try {
      aplicar(await atualizarPreferencias({ ...preferencias, [campo]: valor }));
    } catch {
      setErro('Não foi possível salvar a preferência. Tente de novo em instantes.');
    } finally {
      setSalvando(null);
    }
  };

  return { valores: preferencias, erro, salvando, trocar };
}

/** O que a seção de preferências recebe para desenhar os controles. */
export type EdicaoPreferencias = ReturnType<typeof usePreferencias>;
