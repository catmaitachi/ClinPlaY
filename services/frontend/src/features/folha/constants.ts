import type { CategoriaLancamento, MotivoRescisao, NaturezaLancamento, TipoLancamento, UnidadeLancamento } from './types.ts';

/**
 * Como cada categoria se apresenta e o cálculo que ela costuma ter.
 *
 * O `padrao` só PREENCHE o formulário (falta = 100% do dia): quem lança pode trocar, e quem
 * calcula o total é o servidor. A natureza e a unidade espelham `CategoriaLancamento` no
 * Spring, que é quem decide de verdade.
 */
export type DefinicaoCategoria = {
  rotulo: string;
  natureza: NaturezaLancamento;
  unidade: UnidadeLancamento;
  padrao: { tipo: TipoLancamento; valor: string };
  exigeDescricao?: boolean;
};

export const CATEGORIAS: Record<CategoriaLancamento, DefinicaoCategoria> = {
  FALTA_INJUSTIFICADA: { rotulo: 'Falta injustificada', natureza: 'DESCONTO', unidade: 'DIA', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  ATRASO: { rotulo: 'Atraso', natureza: 'DESCONTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  ADIANTAMENTO_SALARIAL: { rotulo: 'Adiantamento salarial', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  PENSAO_ALIMENTICIA: { rotulo: 'Pensão alimentícia', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'PERCENTUAL', valor: '' } },
  OUTRO_DESCONTO: { rotulo: 'Outro desconto', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' }, exigeDescricao: true },
  VALE_TRANSPORTE: { rotulo: 'Vale-transporte', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  VALE_REFEICAO: { rotulo: 'Vale-refeição', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  PLANO_DE_SAUDE: { rotulo: 'Plano de saúde', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  ADICIONAL_NOTURNO: { rotulo: 'Adicional noturno', natureza: 'PROVENTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '20' } },
  PERICULOSIDADE: { rotulo: 'Periculosidade', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'PERCENTUAL', valor: '30' } },
  /* Em reais: a base legal é o salário mínimo (CLT, art. 192), que o sistema não guarda. */
  INSALUBRIDADE: { rotulo: 'Insalubridade', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  COMISSAO: { rotulo: 'Comissão', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  HORA_EXTRA: { rotulo: 'Hora extra', natureza: 'PROVENTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '150' } },
  DECIMO_TERCEIRO: { rotulo: 'Décimo terceiro', natureza: 'PROVENTO', unidade: 'AVO', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  OUTRO_PROVENTO: { rotulo: 'Outro provento', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' }, exigeDescricao: true },
};

export function categoriasDe(natureza: NaturezaLancamento) {
  return (Object.keys(CATEGORIAS) as CategoriaLancamento[]).filter((c) => CATEGORIAS[c].natureza === natureza);
}

/** Os rótulos de cada unidade: o que a quantidade conta, e de que é o percentual. */
export const UNIDADES: Record<UnidadeLancamento, { quantidade: string; base: string; porUnidade: string }> = {
  MES: { quantidade: 'Quantidade', base: 'do salário', porUnidade: '' },
  DIA: { quantidade: 'Dias', base: 'do dia', porUnidade: 'por dia' },
  HORA: { quantidade: 'Horas', base: 'da hora', porUnidade: 'por hora' },
  AVO: { quantidade: 'Meses (avos)', base: 'de 1/12 do salário', porUnidade: 'por avo' },
};

/** O teto do percentual, espelho do `LancamentoService`: o servidor recusa acima dele. */
export const TETO_PERCENTUAL: Record<NaturezaLancamento, number> = { DESCONTO: 100, PROVENTO: 300 };

/**
 * Os motivos de desligamento, com o que cada um pede no formulário. `aviso` e `multa`
 * espelham `MotivoRescisao` no Spring só para a tela não pedir o que não entra na conta;
 * quem decide o que é devido é o servidor, que ignora o que o motivo não usa.
 */
export const MOTIVOS: Record<MotivoRescisao, { rotulo: string; aviso: boolean; multa: boolean }> = {
  SEM_JUSTA_CAUSA: { rotulo: 'Dispensa sem justa causa', aviso: true, multa: true },
  JUSTA_CAUSA: { rotulo: 'Dispensa por justa causa', aviso: false, multa: false },
  PEDIDO_DE_DEMISSAO: { rotulo: 'Pedido de demissão', aviso: false, multa: false },
  ACORDO: { rotulo: 'Acordo entre as partes', aviso: true, multa: true },
  TERMINO_DE_CONTRATO: { rotulo: 'Fim de contrato por prazo determinado', aviso: false, multa: false },
};
