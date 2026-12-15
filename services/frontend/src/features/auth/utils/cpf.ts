/**
 * O CPF do profissional (RNF13): máscara e a verificação matemática dos dígitos.
 *
 * É ESPELHO de `shared/validation/Cpf.java`, e quem decide é o servidor; a conta aqui
 * existe para o erro de digitação aparecer no campo, enquanto a pessoa ainda olha para
 * ele, e não depois do envio. Os testes dos dois lados usam os mesmos números
 * (`cpf.test.ts` e `CpfTest`): uma divergência entre eles é defeito de um dos dois.
 *
 * Confere a FORMA, não a existência: um CPF que passa aqui pode não estar na Receita.
 */

/** "000.000.000-00": 14 caracteres com a máscara aplicada. */
export const CPF_MAX_LENGTH = 14;
export const CPF_PATTERN = String.raw`\d{3}\.\d{3}\.\d{3}-\d{2}`;

export const CPF_INCOMPLETO = 'Digite os 11 números do CPF.';
/** A mesma frase do servidor (`ApiException.cpfInvalido`), e a única cópia no cliente: as telas a importam. */
export const CPF_INVALIDO = 'Digite um CPF válido';

const somenteDigitos = (valor: string) => valor.replace(/\D/g, '');

/** Aplica a máscara progressivamente: 123 → 123.4 → 123.456.789-09. */
export function formatarCpf(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** O dígito da posição `n`: os `n` anteriores, com pesos de `n + 1` até 2 (módulo 11). */
function digito(d: string, n: number): number {
  let soma = 0;
  for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** Os 11 dígitos conferem. Aceita com ou sem máscara; sequência repetida não vale. */
export function cpfValido(valor: string): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  return digito(d, 9) === Number(d[9]) && digito(d, 10) === Number(d[10]);
}

/**
 * A frase do campo, ou vazio quando está certo. Campo vazio também é vazio: quem diz que
 * ele falta é o `required`, com a frase do próprio navegador.
 */
export function problemaDoCpf(valor: string): string {
  const d = somenteDigitos(valor);
  if (d.length === 0) return '';
  if (d.length < 11) return CPF_INCOMPLETO;
  return cpfValido(d) ? '' : CPF_INVALIDO;
}
