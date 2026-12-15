import { nomeDaCompetencia, numero, reais } from './formato.ts';
import type { Calculo, CalculoInss, CalculoIrrf, Lancamento } from './types.ts';

/**
 * A memória de cálculo do RF26 em frases: cada desconto legal com a conta que o explica.
 *
 * Só ESCREVE. Todo número vem pronto do servidor (`Calculo`), e nada aqui soma, multiplica
 * ou arredonda dinheiro: é o que deixa a tela mostrar "R$ 3.000,00 × 12% − R$ 111,40" sem
 * uma segunda cópia da regra, que divergiria no centavo. Funções puras, como `formato.ts`.
 */

/**
 * Um desconto legal pronto para a tela: `detalhes` é a conta inteira, linha a linha, para a
 * memória de cálculo; `resumo` é uma frase só, para o cartão do contracheque.
 */
export type LinhaLegal = { chave: string; rotulo: string; detalhes: string[]; resumo: string; valor: number };

const porcento = (aliquota: number) => `${numero(aliquota)}%`;

/** "R$ 3.000,00 × 12% − R$ 111,40", sem a parcela quando ela é zero (a primeira faixa). */
function conta(base: number, aliquota: number, deducao: number) {
  const produto = `${reais(base)} × ${porcento(aliquota)}`;
  return deducao > 0 ? `${produto} − ${reais(deducao)}` : produto;
}

function inss(chave: string, rotulo: string, i: CalculoInss): LinhaLegal {
  const formula = conta(i.base, i.aliquota, i.deducao);
  const detalhes = i.limitadoAoTeto ? [`${reais(i.remuneracao)} limitados ao teto de ${reais(i.teto)}`, formula] : [formula];
  return { chave, rotulo, detalhes, resumo: formula, valor: i.valor };
}

/**
 * Três passos, na ordem em que a conta acontece: a base (rendimento menos as deduções que
 * valeram), a tabela e a redução de 2026.
 *
 * @param rendimento o nome do que é tributado: "Rendimento" no mês, "13º" no décimo terceiro
 */
function irrf(chave: string, rotulo: string, i: CalculoIrrf, rendimento: string): LinhaLegal {
  const deducao = i.simplificado && i.descontoSimplificado !== null
    ? `${reais(i.descontoSimplificado)} do desconto simplificado, maior que ${i.pensao > 0 ? 'INSS e pensão' : 'o INSS'}`
    : [`${reais(i.inss)} de INSS`, i.pensao > 0 ? `${reais(i.pensao)} de pensão` : null].filter(Boolean).join(' − ');
  const tabela = i.aliquota === 0
    ? `Base de ${reais(i.base)}, na faixa isenta`
    : `Base: ${conta(i.base, i.aliquota, i.deducao)} = ${reais(i.imposto)}`;
  const detalhes = [`${rendimento} de ${reais(i.rendimentos)} − ${deducao}`, tabela];
  if (i.reducao > 0) detalhes.push(`Redução da Lei 15.270/2025: − ${reais(i.reducao)}`);

  let resumo = tabela;
  if (i.reducao > 0) {
    resumo = i.valor === 0
      ? 'Zerado pela redução da Lei 15.270/2025'
      : `${reais(i.imposto)} pela tabela, menos ${reais(i.reducao)} da redução de 2026`;
  }
  return { chave, rotulo, detalhes, resumo, valor: i.valor };
}

/** Os descontos legais do contracheque, na ordem do holerite. Os do 13º e o vale só quando existem. */
export function linhasLegais(c: Calculo): LinhaLegal[] {
  const linhas = [inss('inss', 'INSS', c.inss), irrf('irrf', 'Imposto de renda', c.irrf, 'Rendimento')];
  if (c.decimoTerceiro) {
    const d = c.decimoTerceiro;
    linhas.push(inss('inss-13', 'INSS do 13º', d.inss), irrf('irrf-13', 'Imposto de renda do 13º', d.irrf, '13º'));
  }
  if (c.valeTransporte) {
    const v = c.valeTransporte;
    const frase = `6% do salário base (${reais(v.limite)}), até o valor do vale (${reais(v.vale)})`;
    linhas.push({ chave: 'vale', rotulo: 'Coparticipação do vale-transporte', detalhes: [frase], resumo: frase, valor: v.valor });
  }
  return linhas;
}

/**
 * O que a linha faz com as bases, dito só quando foge do comum: provento que NÃO é salário,
 * o 13º à parte, e desconto que mexe na base. Hora extra entrar no INSS é o esperado e não
 * ganha frase.
 */
export function efeitoNaBase(l: Pick<Lancamento, 'natureza' | 'incidencia'>) {
  if (l.natureza === 'PROVENTO') {
    if (l.incidencia === 'NENHUMA') return 'Fora da base do INSS e do imposto de renda';
    if (l.incidencia === 'DECIMO_TERCEIRO') return 'INSS e imposto de renda calculados à parte';
    return null;
  }
  if (l.incidencia === 'REMUNERACAO') return 'Reduz a base do INSS e do imposto de renda';
  if (l.incidencia === 'DEDUCAO_IR') return 'Dedução legal do imposto de renda';
  return null;
}

/** "INSS pela tabela de janeiro de 2026 e imposto de renda pela de janeiro de 2026." */
export function descreverTabelas(c: Calculo) {
  return `INSS pela tabela de ${nomeDaCompetencia(c.inss.tabela)} e imposto de renda pela de ${nomeDaCompetencia(c.irrf.tabela)}.`;
}
