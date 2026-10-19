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

const plural = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`;

/**
 * A regra do lançamento numa frase curta, nas palavras do formulário da categoria: "2 dias",
 * "30 minutos", "10 horas com adicional de 50%", "R$ 35,00 por dia × 22", "20% do salário".
 *
 * É o que deixa conferir DE ONDE veio o total sem abrir a edição. Um valor em reais no mês
 * não tem frase (seria o próprio total repetido), e o lançamento que não cabe na forma da
 * categoria cai na frase genérica: "100% do dia × 2", "R$ 12,00 por hora × 1,5".
 */
export function descreverCalculo(l: Pick<Lancamento, 'categoria' | 'tipo' | 'valor' | 'quantidade'>) {
  const { forma, unidade: u } = CATEGORIAS[l.categoria];
  const percentual = l.tipo === 'PERCENTUAL';
  if (forma.tipo === 'quantidade' && percentual && l.valor === 100) {
    if (u === 'DIA') return plural(l.quantidade, 'dia', 'dias');
    if (u === 'MINUTO') return plural(l.quantidade, 'minuto', 'minutos');
    if (u === 'AVO') return `${numero(l.quantidade)}/12 do salário`;
  }
  if (forma.tipo === 'horas' && percentual && (!forma.somaAHora || l.valor > 100)) {
    const adicional = forma.somaAHora ? l.valor - 100 : l.valor;
    return `${plural(l.quantidade, 'hora', 'horas')} com adicional de ${numero(adicional)}%`;
  }
  if (forma.tipo !== 'quantidade' && forma.tipo !== 'horas' && !percentual) {
    if (l.quantidade === 1) return '';
    if (forma.tipo === 'porDia') return `${reais(l.valor)} por dia × ${numero(l.quantidade)}`;
  }
  const unidade = UNIDADES[u];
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
