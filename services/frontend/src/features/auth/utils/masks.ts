/**
 * Máscaras e limites dos campos do formulário de cadastro.
 * A máscara formata enquanto o usuário digita; o `pattern` do input
 * garante a validação nativa no submit.
 */

/** Telefone brasileiro com DDD: (00) 0000-0000 ou (00) 00000-0000. */
export const TELEFONE_PATTERN = String.raw`\(\d{2}\) \d{4,5}-\d{4}`;
/** "(00) 00000-0000" — 15 caracteres com máscara aplicada. */
export const TELEFONE_MAX_LENGTH = 15;

/** Data no formato dd/mm/aaaa. */
export const DATA_NASCIMENTO_PATTERN = String.raw`\d{2}/\d{2}/\d{4}`;
/** "dd/mm/aaaa" — 10 caracteres com máscara aplicada. */
export const DATA_NASCIMENTO_MAX_LENGTH = 10;

export const NOME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 254;
export const REGISTRO_MAX_LENGTH = 30;

const somenteDigitos = (valor: string) => valor.replace(/\D/g, '');

/** Aplica a máscara de telefone progressivamente: 11 → (11) → (11) 98888-7777. */
export function formatarTelefone(valor: string): string {
  const digitos = somenteDigitos(valor).slice(0, 11);

  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

/** Aplica a máscara de data progressivamente: 31 → 31/12 → 31/12/1990. */
export function formatarDataNascimento(valor: string): string {
  const digitos = somenteDigitos(valor).slice(0, 8);

  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

/**
 * Converte "dd/mm/aaaa" para o ISO-8601 que a API espera ("aaaa-mm-dd").
 * Devolve `null` quando a data ainda está incompleta ou não existe no calendário.
 */
export function dataParaISO(valor: string): string | null {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (!partes) return null;

  const [, dia, mes, ano] = partes;
  const data = new Date(`${ano}-${mes}-${dia}T00:00:00Z`);

  // Rejeita 31/02 e afins, que o Date normalizaria para o mês seguinte.
  if (Number.isNaN(data.getTime()) || data.getUTCDate() !== Number(dia)) return null;

  return `${ano}-${mes}-${dia}`;
}

/** Caminho inverso, para preencher o formulário a partir da API. */
export function isoParaData(iso: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}
