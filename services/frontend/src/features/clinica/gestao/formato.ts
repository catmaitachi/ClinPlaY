import { CATEGORIAS, UNIDADES } from './constants';
import type { Lancamento } from './types';

/**
 * Formato dos dados da folha: dinheiro, competência e a leitura de número digitado.
 *
 * Funções puras, sem React, pelo mesmo motivo de `lib/imagem.ts`: a tela cuida do gesto,
 * e o que é regra de formato fica conferível sem montar árvore nenhuma.
 */

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUMERO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const MES_E_ANO = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  /* UTC nos dois lados (aqui e no `Date.UTC` abaixo): com o fuso local, o dia 1 à
     meia-noite de Brasília é dia 31 do mês anterior em UTC, e "outubro" sairia
     "setembro" para metade dos fusos do mundo. */
  timeZone: 'UTC',
});

export const reais = (valor: number) => REAIS.format(valor);
export const numero = (valor: number) => NUMERO.format(valor);

/** `2026-10` vira "outubro de 2026". */
export function nomeDaCompetencia(competencia: string) {
  const [ano, mes] = competencia.split('-').map(Number);
  if (!ano || !mes) return competencia;
  return MES_E_ANO.format(new Date(Date.UTC(ano, mes - 1, 1)));
}

/** O mês de hoje no fuso de quem usa, no formato do `<input type="month">`. */
export function competenciaAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * "contracheque-2026-10-ana-souza.pdf": o mesmo nome que o servidor põe no
 * `Content-Disposition`, que a tela não lê (ver `lib/arquivo.ts`).
 */
export function nomeDoContracheque(competencia: string, nome: string) {
  const slug = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return `contracheque-${competencia}${slug ? `-${slug}` : ''}.pdf`;
}

/** `2026-03-01` vira "01/03/2026", sem passar pelo fuso (meio-dia não vira o dia anterior). */
export function dataCurta(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');
}

/**
 * A regra do lançamento numa frase curta: "100% do dia × 2", "20% do salário",
 * "R$ 12,00 por hora × 1,5".
 *
 * É o que deixa conferir DE ONDE veio o total sem abrir a edição. A quantidade só aparece
 * quando multiplica de verdade: "× 1" em toda linha seria ruído.
 */
export function descreverCalculo(l: Pick<Lancamento, 'categoria' | 'tipo' | 'valor' | 'quantidade'>) {
  const unidade = UNIDADES[CATEGORIAS[l.categoria].unidade];
  const base = l.tipo === 'PERCENTUAL'
    ? `${numero(l.valor)}% ${unidade.base}`
    : [reais(l.valor), unidade.porUnidade].filter(Boolean).join(' ');
  return l.quantidade === 1 ? base : `${base} × ${numero(l.quantidade)}`;
}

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
  const limpo = texto.trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (limpo === '') return null;
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return null;
  return Number(normal);
}

/** Um número do servidor de volta ao campo, com vírgula. */
export const numeroParaCampo = (valor: number) => String(valor).replace('.', ',');
