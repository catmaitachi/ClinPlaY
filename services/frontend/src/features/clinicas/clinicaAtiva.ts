/**
 * A última clínica que o profissional abriu, para o início levá-lo direto a ela.
 * Fica no `localStorage` porque é conveniência de quem usa este navegador; se
 * sumir, o início abre a primeira clínica da lista.
 */
const CHAVE = 'clinplay:clinica-ativa';

export function lembrarClinicaAtiva(clinicaId: string) {
  try {
    localStorage.setItem(CHAVE, clinicaId);
  } catch {
    /* sem armazenamento, sem lembrança */
  }
}

export function clinicaLembrada(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}
