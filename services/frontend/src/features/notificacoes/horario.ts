/**
 * O horário que o campo deu, no formato que o servidor guarda: "9:5" vira "09:05".
 * Fora de 00:00 a 23:59, ou fora do formato, devolve nulo e a tela não envia.
 */
export function horarioLocalParaServidor(hhmm: string): string | null {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(hhmm.trim());
  if (!m) return null;
  const hora = Number(m[1]);
  const minuto = Number(m[2]);
  if (hora > 23 || minuto > 59) return null;
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
}

/**
 * O fuso do aparelho, que decide o "mesmo dia" do lembrete. Vai junto de cada escolha:
 * quem viaja passa a receber no horário local novo assim que a tela salvar algo de lá.
 */
export function fusoDoAparelho(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}
