import { CATEGORIAS } from '../../../features/folha/constants.ts';
import type {
  Calculo,
  CalculoInss,
  CalculoIrrf,
  CategoriaLancamento,
  Incidencia,
  MotivoRescisao,
  NaturezaLancamento,
  TipoLancamento,
  UnidadeLancamento,
} from '../../../features/folha/types.ts';

/**
 * A conta da folha na demonstração: uma porta enxuta de `LancamentoFolha.total`, de
 * `CalculoDoSalario` (INSS, IRRF, 13º, vale-transporte e FGTS, com `TabelasLegais`) e de
 * `Rescisao.calcular` do servidor (módulo `folha`), para a demo responder com números
 * coerentes. Quem calcula de verdade é o servidor; os testes daqui conferem os mesmos
 * valores dos testes de lá, e uma divergência é defeito de um dos dois.
 */

/* O minuto é um sessenta avos da hora: 220 × 60. */
const DIVISOR: Record<UnidadeLancamento, number> = { MES: 1, DIA: 30, HORA: 220, MINUTO: 13_200, AVO: 12 };

/** Arredonda meio centavo para cima, uma vez, no fim (HALF_UP do servidor). */
const centavos = (valor: number) => Math.round(valor * 100 + 1e-7) / 100;

export function totalDoLancamento(
  salarioBase: number,
  l: { categoria: CategoriaLancamento; tipo: TipoLancamento; valor: number; quantidade: number },
): number {
  if (l.tipo === 'FIXO') return centavos(l.valor * l.quantidade);
  return centavos((salarioBase * l.valor * l.quantidade) / (100 * DIVISOR[CATEGORIAS[l.categoria].unidade]));
}

const MOTIVO: Record<MotivoRescisao, { avisoDoEmpregador: boolean; aviso: number; multa: number }> = {
  SEM_JUSTA_CAUSA: { avisoDoEmpregador: true, aviso: 100, multa: 40 },
  JUSTA_CAUSA: { avisoDoEmpregador: false, aviso: 0, multa: 0 },
  PEDIDO_DE_DEMISSAO: { avisoDoEmpregador: false, aviso: 0, multa: 0 },
  ACORDO: { avisoDoEmpregador: true, aviso: 50, multa: 20 },
  TERMINO_DE_CONTRATO: { avisoDoEmpregador: false, aviso: 0, multa: 0 },
};

type Data = { a: number; m: number; d: number };
const ler = (iso: string): Data => {
  const [a, m, d] = iso.split('-').map(Number);
  return { a, m, d };
};
const diasNoMes = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const epoch = ({ a, m, d }: Data) => Date.UTC(a, m - 1, d) / 86_400_000;
const somarDias = (x: Data, dias: number): Data => {
  const t = new Date(Date.UTC(x.a, x.m - 1, x.d + dias));
  return { a: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const somarMeses = (x: Data, meses: number): Data => {
  const total = x.a * 12 + (x.m - 1) + meses;
  const a = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { a, m, d: Math.min(x.d, diasNoMes(a, m)) };
};
const depois = (x: Data, y: Data) => epoch(x) > epoch(y);

/** `java.time.Period.between`, para datas em ordem: anos, meses e dias de calendário. */
function periodo(inicio: Data, fim: Data) {
  let meses = (fim.a * 12 + fim.m) - (inicio.a * 12 + inicio.m);
  let dias = fim.d - inicio.d;
  if (meses > 0 && dias < 0) {
    meses--;
    dias = epoch(fim) - epoch(somarMeses(inicio, meses));
  }
  return { anos: Math.floor(meses / 12), meses: meses % 12, dias };
}

export type EntradaDaRescisao = {
  salarioBase: number;
  admissao: string;
  desligamentoEm: string;
  motivo: MotivoRescisao;
  avisoIndenizado: boolean;
  /** O do extrato. Nulo num motivo com multa, a conta o estima pelo contrato. */
  saldoFgts: number | null;
  /** O FGTS de cada mês (`AAAA-MM`) com contracheque FECHADO, que entra no lugar da estimativa. */
  fgtsDasFolhasFechadas?: Record<string, number>;
};

export function calcularRescisao(e: EntradaDaRescisao) {
  const admissao = ler(e.admissao);
  const desligamento = ler(e.desligamentoEm);
  const m = MOTIVO[e.motivo];

  const inicioDoMes = { ...desligamento, d: 1 };
  const desde = depois(admissao, inicioDoMes) ? admissao : inicioDoMes;
  const diasTrabalhados = Math.min(30, desligamento.d - desde.d + 1);
  const saldoSalario = centavos((e.salarioBase * diasTrabalhados) / 30);

  const indenizado = m.avisoDoEmpregador && e.avisoIndenizado;
  const anos = periodo(admissao, desligamento).anos;
  const diasDeAviso = indenizado ? Math.min(90, 30 + 3 * anos) : 0;
  const avisoPrevio = centavos((e.salarioBase * diasDeAviso * m.aviso) / 3000);

  const fim = somarDias(desligamento, diasDeAviso);
  const inicioDoPeriodo = somarMeses(admissao, 12 * periodo(admissao, fim).anos);
  const p = periodo(inicioDoPeriodo, somarDias(fim, 1));
  const avosDeFerias = e.motivo === 'JUSTA_CAUSA' ? 0 : Math.min(12, p.meses + (p.dias >= 15 ? 1 : 0) + 12 * p.anos);
  /* salário / 12 × avos × 4/3 = salário × avos / 9. */
  const feriasProporcionais = centavos((e.salarioBase * avosDeFerias) / 9);

  const saldoFgtsEstimado = m.multa > 0 && e.saldoFgts == null;
  const saldoFgts = m.multa === 0 ? null
    : saldoFgtsEstimado ? estimarFgts(e, admissao, desligamento, saldoSalario + avisoPrevio) : e.saldoFgts;
  const multaRescisoria = saldoFgts != null ? centavos((saldoFgts * m.multa) / 100) : 0;
  const total = centavos(saldoSalario + avisoPrevio + feriasProporcionais + multaRescisoria);

  return {
    diasTrabalhados, saldoSalario, diasDeAviso, avisoPrevio, avosDeFerias, feriasProporcionais, multaRescisoria, total,
    saldoFgts, saldoFgtsEstimado,
  };
}

/**
 * `Rescisao.estimarFgts`: 8% de cada mês da admissão ao mês anterior ao desligamento, com um
 * doze avos de 13º (no mês da admissão, só os dias trabalhados no mês comercial de 30), ou o
 * FGTS do contracheque fechado daquele mês; e 8% do saldo de salário e do aviso do último.
 * Cada mês arredondado sozinho, como o depósito de verdade.
 */
function estimarFgts(e: EntradaDaRescisao, admissao: Data, desligamento: Data, ultimoMes: number) {
  let soma = 0;
  const fim = desligamento.a * 12 + desligamento.m;
  for (let i = admissao.a * 12 + admissao.m; i < fim; i++) {
    const a = Math.floor((i - 1) / 12);
    const mes = `${a}-${String(i - a * 12).padStart(2, '0')}`;
    const fechado = e.fgtsDasFolhasFechadas?.[mes];
    if (fechado != null) {
      soma += fechado;
      continue;
    }
    const primeiro = i === admissao.a * 12 + admissao.m;
    const dias = primeiro ? Math.max(1, Math.min(30, 31 - admissao.d)) : 30;
    /* salário × dias/30 × 13/12 × 8%, numa fração só. */
    soma += centavos((e.salarioBase * dias * 13 * 8) / (30 * 12 * 100));
  }
  return centavos(soma + centavos((ultimoMes * 8) / 100));
}

// ---------------------------------------------------------------- RF26, os descontos legais

/** A incidência de cada categoria (`CategoriaLancamento` no servidor): o que entra nas bases. */
export const INCIDENCIA: Record<CategoriaLancamento, Incidencia> = {
  FALTA_INJUSTIFICADA: 'REMUNERACAO',
  ATRASO: 'REMUNERACAO',
  ADIANTAMENTO_SALARIAL: 'NENHUMA',
  PENSAO_ALIMENTICIA: 'DEDUCAO_IR',
  OUTRO_DESCONTO: 'NENHUMA',
  VALE_TRANSPORTE: 'NENHUMA',
  VALE_REFEICAO: 'NENHUMA',
  PLANO_DE_SAUDE: 'NENHUMA',
  ADICIONAL_NOTURNO: 'REMUNERACAO',
  PERICULOSIDADE: 'REMUNERACAO',
  INSALUBRIDADE: 'REMUNERACAO',
  COMISSAO: 'REMUNERACAO',
  HORA_EXTRA: 'REMUNERACAO',
  DECIMO_TERCEIRO: 'DECIMO_TERCEIRO',
  OUTRO_PROVENTO: 'REMUNERACAO',
};

type Faixa = { ate: number | null; aliquota: number; deducao: number };
type Tabela = { desde: string; faixas: Faixa[] };
type Reducao = { isentoAte: number; maxima: number; ate: number; constante: number; fator: number };
type TabelaIrrf = { tabela: Tabela; descontoSimplificado: number; reducao: Reducao | null };

const f = (ate: number | null, aliquota: number, deducao: number): Faixa => ({ ate, aliquota, deducao });

/* As de `TabelasLegais`, com as mesmas vigências. Tabela nova lá, tabela nova aqui. */
const INSS: Tabela[] = [
  { desde: '2024-01', faixas: [f(1412, 7.5, 0), f(2666.68, 9, 21.18), f(4000.03, 12, 101.18), f(7786.02, 14, 181.18)] },
  { desde: '2025-01', faixas: [f(1518, 7.5, 0), f(2793.88, 9, 22.77), f(4190.83, 12, 106.59), f(8157.41, 14, 190.4)] },
  { desde: '2026-01', faixas: [f(1621, 7.5, 0), f(2902.84, 9, 24.32), f(4354.27, 12, 111.4), f(8475.55, 14, 198.49)] },
];
const FAIXAS_IRRF_2025 = [f(2428.8, 0, 0), f(2826.65, 7.5, 182.16), f(3751.05, 15, 394.16), f(4664.68, 22.5, 675.49), f(null, 27.5, 908.73)];
const IRRF: TabelaIrrf[] = [
  {
    tabela: { desde: '2024-02', faixas: [f(2259.2, 0, 0), f(2826.65, 7.5, 169.44), f(3751.05, 15, 381.44), f(4664.68, 22.5, 662.77), f(null, 27.5, 896)] },
    descontoSimplificado: 564.8,
    reducao: null,
  },
  { tabela: { desde: '2025-05', faixas: FAIXAS_IRRF_2025 }, descontoSimplificado: 607.2, reducao: null },
  {
    tabela: { desde: '2026-01', faixas: FAIXAS_IRRF_2025 },
    descontoSimplificado: 607.2,
    reducao: { isentoAte: 5000, maxima: 312.89, ate: 7350, constante: 978.62, fator: 0.133145 },
  },
];

/** A última vigência que começou até a competência; antes da primeira, a primeira. */
function vigente<T>(lista: T[], desde: (t: T) => string, competencia: string): T {
  return lista.filter((t) => desde(t) <= competencia).at(-1) ?? lista[0];
}

/** `TabelaProgressiva.aplicar`: base × alíquota − parcela, com a base limitada ao teto. */
function aplicar(t: Tabela, base: number) {
  const teto = t.faixas.at(-1)!.ate;
  const efetiva = teto != null && base > teto ? teto : Math.max(0, base);
  const faixa = t.faixas.find((x) => x.ate == null || efetiva <= x.ate) ?? t.faixas.at(-1)!;
  const valor = Math.max(0, centavos((efetiva * faixa.aliquota - faixa.deducao * 100) / 100));
  return { base: centavos(efetiva), aliquota: faixa.aliquota, deducao: faixa.deducao, valor };
}

function inss(t: Tabela, remuneracao: number): CalculoInss {
  const teto = t.faixas.at(-1)!.ate!;
  return { tabela: t.desde, remuneracao, teto, limitadoAoTeto: remuneracao > teto, ...aplicar(t, remuneracao) };
}

function irrf(t: TabelaIrrf, rendimentos: number, valorInss: number, pensao: number, permiteSimplificado: boolean): CalculoIrrf {
  const legais = centavos(valorInss + pensao);
  const descontoSimplificado = permiteSimplificado ? t.descontoSimplificado : null;
  const simplificado = descontoSimplificado != null && descontoSimplificado > legais;
  const deducao = simplificado ? descontoSimplificado : legais;
  const calculo = aplicar(t.tabela, Math.max(0, centavos(rendimentos - deducao)));
  let reducao = 0;
  if (t.reducao) {
    const r = t.reducao;
    reducao = rendimentos <= r.isentoAte ? r.maxima
      : rendimentos <= r.ate ? Math.max(0, centavos(r.constante - r.fator * rendimentos)) : 0;
    reducao = Math.min(reducao, calculo.valor);
  }
  return {
    tabela: t.tabela.desde, rendimentos, inss: valorInss, pensao, descontoSimplificado, simplificado,
    base: calculo.base, aliquota: calculo.aliquota, deducao: calculo.deducao, imposto: calculo.valor,
    reducao, valor: centavos(calculo.valor - reducao),
  };
}

type LinhaDoCalculo = { natureza: NaturezaLancamento; categoria: CategoriaLancamento; total: number };

/**
 * `CalculoDoSalario.de`: proventos, descontos legais e líquido de um mês, a partir do salário
 * e dos lançamentos com o total já feito. A tabela é a da competência (`AAAA-MM`).
 */
export function calcularSalario(salarioBase: number, competencia: string, linhas: LinhaDoCalculo[]) {
  let proventos = salarioBase;
  let descontosLancados = 0;
  let remuneracao = salarioBase;
  let pensao = 0;
  let valorDecimo = 0;
  let vale = 0;

  for (const l of linhas) {
    const desconto = l.natureza === 'DESCONTO';
    if (desconto) descontosLancados += l.total;
    else proventos += l.total;
    switch (INCIDENCIA[l.categoria]) {
      case 'REMUNERACAO': remuneracao += desconto ? -l.total : l.total; break;
      case 'DECIMO_TERCEIRO': valorDecimo += l.total; break;
      case 'DEDUCAO_IR': pensao += l.total; break;
      case 'NENHUMA': break;
    }
    if (l.categoria === 'VALE_TRANSPORTE') vale += l.total;
  }
  remuneracao = centavos(Math.max(0, remuneracao));

  const tabelaInss = vigente(INSS, (t) => t.desde, competencia);
  const tabelaIrrf = vigente(IRRF, (t) => t.tabela.desde, competencia);

  const doMes = inss(tabelaInss, remuneracao);
  const impostoDoMes = irrf(tabelaIrrf, remuneracao, doMes.valor, centavos(pensao), true);

  let decimoTerceiro: Calculo['decimoTerceiro'] = null;
  if (valorDecimo > 0) {
    const valor = centavos(valorDecimo);
    const inssDecimo = inss(tabelaInss, valor);
    decimoTerceiro = { valor, inss: inssDecimo, irrf: irrf(tabelaIrrf, valor, inssDecimo.valor, 0, false) };
  }

  let valeTransporte: Calculo['valeTransporte'] = null;
  if (vale > 0) {
    const limite = centavos((salarioBase * 6) / 100);
    valeTransporte = { vale: centavos(vale), limite, valor: Math.min(limite, centavos(vale)) };
  }

  const baseFgts = centavos(remuneracao + (decimoTerceiro?.valor ?? 0));
  const fgts = { base: baseFgts, aliquota: 8, valor: centavos((baseFgts * 8) / 100) };

  const descontosLegais = centavos(doMes.valor + impostoDoMes.valor
    + (decimoTerceiro ? decimoTerceiro.inss.valor + decimoTerceiro.irrf.valor : 0)
    + (valeTransporte?.valor ?? 0));
  const totalProventos = centavos(proventos);
  const totalDescontos = centavos(centavos(descontosLancados) + descontosLegais);

  const calculo: Calculo = {
    remuneracao, inss: doMes, irrf: impostoDoMes, decimoTerceiro, valeTransporte, fgts,
    descontosLancados: centavos(descontosLancados), descontosLegais,
  };
  return { calculo, totalProventos, totalDescontos, valorLiquido: centavos(totalProventos - totalDescontos) };
}
