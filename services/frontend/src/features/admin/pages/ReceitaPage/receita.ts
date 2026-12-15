import type { PontoDaLinha } from '../../../../components/ui/LineChart/LineChart.tsx';

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });
const MES_E_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const MIL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const data = (mes: string) => {
  const [ano, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(ano, m - 1, 15));
};

/**
 * Dinheiro em pouco espaço, para a régua do gráfico e o rótulo das barras: "R$ 890",
 * "R$ 1,2 mil". Os espaços são inquebráveis: embaixo de uma coluna de 4rem, "R$" ficava
 * sozinho numa linha. O valor exato fica na lista do leitor de tela.
 */
export function reaisCurtos(valor: number): string {
  if (Math.abs(valor) < 1000) return `R$\u00a0${Math.round(valor).toLocaleString('pt-BR')}`;
  return `R$\u00a0${MIL.format(valor / 1000)}\u00a0mil`;
}

/** "1 cancelada", "2 canceladas". */
export function contagem(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

/** O topo da régua: o maior mês arredondado para cima num degrau redondo, nunca zero. */
export function topoDaRegua(valores: readonly number[]): number {
  const maior = Math.max(0, ...valores);
  if (maior === 0) return 100;
  const degrau = 10 ** Math.max(1, Math.floor(Math.log10(maior)));
  return Math.ceil(maior / (degrau / 2)) * (degrau / 2);
}

/** O recebido por mês na linha: o mês curto embaixo do ponto, o mês e o valor por extenso para o leitor de tela. */
export function pontosDaReceita(porMes: ReadonlyArray<{ mes: string; total: number }>): PontoDaLinha[] {
  return porMes.map((m) => ({
    id: m.mes,
    rotulo: MES.format(data(m.mes)).replace('.', ''),
    valor: m.total,
    descricao: `${MES_E_ANO.format(data(m.mes))}: ${REAIS.format(m.total)} recebidos`,
  }));
}

/** "outubro": o nome do mês para o título do destaque ("Recebido em outubro"). */
export function nomeDoMes(competencia: string): string {
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(data(competencia));
}
