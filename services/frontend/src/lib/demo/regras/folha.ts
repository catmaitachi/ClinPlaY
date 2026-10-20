import { CATEGORIAS } from '../../../features/folha/constants.ts';
import type { CategoriaLancamento, MotivoRescisao, TipoLancamento, UnidadeLancamento } from '../../../features/folha/types.ts';

/**
 * A conta da folha na demonstração: uma porta enxuta de `LancamentoFolha.total` e de
 * `Rescisao.calcular` do servidor (módulo `folha`), para a demo responder com números
 * coerentes. Quem calcula de verdade é o servidor; os testes daqui conferem os mesmos
 * valores dos testes de lá, e uma divergência é defeito de um dos dois.
 */

const DIVISOR: Record<UnidadeLancamento, number> = { MES: 1, DIA: 30, HORA: 220, AVO: 12 };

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
  saldoFgts: number | null;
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

  const multaRescisoria = m.multa > 0 && e.saldoFgts != null ? centavos((e.saldoFgts * m.multa) / 100) : 0;
  const total = centavos(saldoSalario + avisoPrevio + feriasProporcionais + multaRescisoria);

  return { diasTrabalhados, saldoSalario, diasDeAviso, avisoPrevio, avosDeFerias, feriasProporcionais, multaRescisoria, total };
}
