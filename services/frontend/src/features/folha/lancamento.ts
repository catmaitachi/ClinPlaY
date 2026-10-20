import { CATEGORIAS, UNIDADES, type DefinicaoCategoria } from './constants.ts';
import { lerNumero, numeroParaCampo } from './formato.ts';
import type { CategoriaLancamento, Lancamento, LancamentoRequest, TipoLancamento } from './types.ts';

/**
 * Os campos do formulário de lançamento, e a tradução deles para o pedido ao servidor.
 *
 * Funções puras, como `formato.ts`: a forma de cada categoria (`CATEGORIAS[c].forma`) decide
 * o que a pessoa digita, e aqui mora a ponte entre isso e o que o servidor guarda (tipo,
 * valor e quantidade). Na hora extra, por exemplo, a pessoa digita o ADICIONAL (50%) e o
 * servidor guarda a hora inteira (150%).
 *
 * `livre` é o lançamento que não cabe na forma da categoria: um atraso lançado em reais, um
 * plano de saúde vezes dois. Ele é editado como foi lançado, com os campos genéricos, em vez
 * de ser convertido calado e mudar de valor ao salvar.
 */
export type CamposLancamento = { tipo: TipoLancamento; valor: string; quantidade: string; livre: boolean };

/** O lançamento cabe na forma da categoria dele? */
function encaixa(d: DefinicaoCategoria, l: Pick<Lancamento, 'tipo' | 'valor' | 'quantidade'>) {
  switch (d.forma.tipo) {
    case 'valor': return l.tipo === 'FIXO' && l.quantidade === 1;
    case 'porDia': return l.tipo === 'FIXO';
    case 'valorOuPercentual': return l.quantidade === 1;
    case 'quantidade': return l.tipo === 'PERCENTUAL' && l.valor === 100;
    case 'horas': return l.tipo === 'PERCENTUAL' && (!d.forma.somaAHora || l.valor > 100);
  }
}

/** O adicional da hora a partir do percentual guardado, e de volta. */
const somaDaHora = (d: DefinicaoCategoria) => (d.forma.tipo === 'horas' && d.forma.somaAHora ? 100 : 0);

/** Os campos de uma categoria: os padrões dela, ou os de um lançamento em edição. */
export function camposDe(categoria: CategoriaLancamento, inicial?: Lancamento): CamposLancamento {
  const d = CATEGORIAS[categoria];
  if (!inicial) {
    const valor = d.forma.tipo === 'horas' ? String(Number(d.padrao.valor) - somaDaHora(d)) : d.padrao.valor;
    return { tipo: d.padrao.tipo, valor, quantidade: '', livre: false };
  }
  const livre = !encaixa(d, inicial);
  const valor = !livre && d.forma.tipo === 'horas' ? inicial.valor - somaDaHora(d) : inicial.valor;
  return { tipo: inicial.tipo, valor: numeroParaCampo(valor), quantidade: numeroParaCampo(inicial.quantidade), livre };
}

/** O erro diz o campo, para a tela o mostrar embaixo dele, onde o olho está ao corrigir. */
type Leitura = { pedido: Pick<LancamentoRequest, 'tipo' | 'valor' | 'quantidade'> } | { erro: string; campo: 'valor' | 'quantidade' };

const confira = (oQue: string) => `Confira ${oQue}: um número maior que zero, com até duas casas decimais.`;

/** Um número maior que zero, ou a mensagem que diz qual campo conferir. */
function positivo(texto: string, oQue: string): number | string {
  const n = lerNumero(texto);
  return n === null || n <= 0 ? confira(oQue) : n;
}

/** Os campos de volta ao pedido do servidor, ou o primeiro erro de digitação. */
export function lerCampos(categoria: CategoriaLancamento, c: CamposLancamento): Leitura {
  const d = CATEGORIAS[categoria];
  const forma = c.livre ? null : d.forma;
  const precisaValor = forma?.tipo !== 'quantidade';
  const precisaQuantidade = !forma || forma.tipo === 'porDia' || forma.tipo === 'quantidade' || forma.tipo === 'horas';

  const valor = precisaValor ? positivo(c.valor, forma?.tipo === 'horas' ? 'o adicional' : 'o valor') : 100;
  if (typeof valor === 'string') return { erro: valor, campo: 'valor' };
  const rotuloQuantidade = forma?.tipo === 'quantidade' || forma?.tipo === 'horas' ? forma.rotulo
    : forma?.tipo === 'porDia' ? 'Dias' : UNIDADES[d.unidade].quantidade;
  const quantidade = precisaQuantidade ? positivo(c.quantidade, `"${rotuloQuantidade}"`) : 1;
  if (typeof quantidade === 'string') return { erro: quantidade, campo: 'quantidade' };

  switch (forma?.tipo) {
    case undefined: return { pedido: { tipo: c.tipo, valor, quantidade } };
    case 'quantidade': return { pedido: { tipo: 'PERCENTUAL', valor: 100, quantidade } };
    case 'horas': return { pedido: { tipo: 'PERCENTUAL', valor: valor + somaDaHora(d), quantidade } };
    case 'valorOuPercentual': return { pedido: { tipo: c.tipo, valor, quantidade } };
    default: return { pedido: { tipo: 'FIXO', valor, quantidade } };
  }
}
