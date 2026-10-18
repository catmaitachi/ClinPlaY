/**
 * O exercício que a paciente acabou de fazer, para o início marcá-lo uma vez
 * (contrato da Semana viva: "exercício que muda de estado reordena no lugar e
 * fica marcado até ser notado"). Fica no `sessionStorage` e é lido uma vez só:
 * recarregar depois não repete o aviso. Sem armazenamento, a tela segue sem a
 * marca.
 */
const CHAVE = 'clinplay:feito-recente';

export type FeitoRecente = { prescricaoId: string; exercicio: string; streakAntes: number | null };

export function guardarFeitoRecente(feito: FeitoRecente) {
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify(feito));
  } catch {
    /* sem armazenamento, sem marca */
  }
}

/** Lê sem apagar: o componente apaga depois de montar (o modo estrito do React chama o inicializador duas vezes). */
export function lerFeitoRecente(): FeitoRecente | null {
  try {
    const valor = sessionStorage.getItem(CHAVE);
    return valor ? (JSON.parse(valor) as FeitoRecente) : null;
  } catch {
    return null;
  }
}

/** A marca vale para uma visita ao início; depois, esquece. */
export function esquecerFeitoRecente() {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    /* nada a esquecer */
  }
}
