/**
 * O recado de que a sessão foi encerrada por outro aparelho (IDE-15), levado do `api`
 * até o cartão de login da landing.
 *
 * Viaja pelo `sessionStorage` e não pelo `state` do roteador porque a ida é uma recarga
 * completa (`location.assign`): a landing vive fora do `AuthProvider`, e nada da conta
 * derrubada deve sobreviver na memória da aba. É lido uma vez e apagado na leitura, para
 * o aviso não voltar no próximo F5.
 */
const CHAVE = 'clinplay:sessao-encerrada';

export function marcarSessaoEncerrada() {
  try {
    sessionStorage.setItem(CHAVE, '1');
  } catch {
    /* Sem storage (aba privada restrita): a pessoa cai no login sem o aviso, que é o
       mesmo destino com uma frase a menos. */
  }
}

export function lerSessaoEncerrada(): boolean {
  try {
    const marcada = sessionStorage.getItem(CHAVE) === '1';
    sessionStorage.removeItem(CHAVE);
    return marcada;
  } catch {
    return false;
  }
}
