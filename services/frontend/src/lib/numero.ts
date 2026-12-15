/**
 * Número digitado por gente: ler e devolver ao campo.
 *
 * Funções puras, sem React, para o formato ficar conferível com `node --test`.
 */

/**
 * Lê um número digitado à brasileira ou à americana.
 *
 * "1.234,56", "1234,56" e "1234.56" são o mesmo número, e quem digita não deveria precisar
 * saber qual o sistema espera. A regra: havendo vírgula, ela é o decimal e os pontos são
 * milhar; sem vírgula, o ponto é o decimal.
 *
 * Devolve `null` para o que não é número ou tem mais de duas casas, e não zero: zero é um
 * valor, e confundi-lo com "não entendi" gravaria um desconto de R$ 0.
 */
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, '').replace(/^R\$/i, '').replace(/%$/, '');
  if (limpo === '') return null;
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return null;
  return Number(normal);
}

const COM_CENTAVOS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ATE_DUAS = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/**
 * Um número de volta ao campo, à brasileira: "3.000,00" quando são centavos, "1,5" quando
 * é quantidade ou percentual.
 */
export function numeroParaCampo(valor: number, centavos = false): string {
  return (centavos ? COM_CENTAVOS : ATE_DUAS).format(valor);
}
