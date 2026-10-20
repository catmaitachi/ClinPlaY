/**
 * Contratos da gestão da clínica (folha de pagamento), espelhando os DTOs do Spring em
 * `modules/folha`. Valores em reais chegam como número; datas e competência, como texto
 * ISO (`2026-10-18`, `2026-10`).
 */
export type NaturezaLancamento = 'PROVENTO' | 'DESCONTO';

/** FIXO: reais por unidade. PERCENTUAL: pontos percentuais da base da unidade. */
export type TipoLancamento = 'FIXO' | 'PERCENTUAL';

/** Divide o salário: o mês inteiro, um trinta avos (dia), um duzentos e vinte avos (hora) ou um doze avos. */
export type UnidadeLancamento = 'MES' | 'DIA' | 'HORA' | 'AVO';

/** Descontos (RF25 da lista da disciplina). */
export type CategoriaDesconto =
  | 'FALTA_INJUSTIFICADA' | 'ATRASO' | 'ADIANTAMENTO_SALARIAL' | 'PENSAO_ALIMENTICIA' | 'OUTRO_DESCONTO';

/** Benefícios e adicionais (RF24 da lista da disciplina): três benefícios e seis adicionais, mais "outro". */
export type CategoriaProvento =
  | 'VALE_TRANSPORTE' | 'VALE_REFEICAO' | 'PLANO_DE_SAUDE'
  | 'ADICIONAL_NOTURNO' | 'PERICULOSIDADE' | 'INSALUBRIDADE' | 'COMISSAO' | 'HORA_EXTRA' | 'DECIMO_TERCEIRO'
  | 'OUTRO_PROVENTO';

export type CategoriaLancamento = CategoriaDesconto | CategoriaProvento;

export type Lancamento = {
  id: string; natureza: NaturezaLancamento; categoria: CategoriaLancamento; descricao: string | null;
  tipo: TipoLancamento; valor: number; quantidade: number;
  /** Em reais, calculado pelo servidor: o cliente não refaz a conta. */
  total: number;
};
export type LancamentoRequest = {
  categoria: CategoriaLancamento; descricao: string | null; tipo: TipoLancamento; valor: number; quantidade: number;
};

export type Contracheque = {
  id: string;
  funcionario: { vinculoId: string; nome: string; avatar: string | null };
  cargo: string; salarioBase: number; totalProventos: number; totalDescontos: number; valorLiquido: number;
  lancamentos: Lancamento[];
};

export type FolhaResumo = { id: string; competencia: string; fechada: boolean };
export type Folha = FolhaResumo & { contracheques: Contracheque[] };

export type Contrato = { id: string; cargo: string; salarioBase: number; admissao: string; demissao: string | null };
/** Uma pessoa da equipe, com o contrato ou sem ele: a linha sem contrato é onde nasce o primeiro. */
export type Funcionario = { vinculoId: string; nome: string; avatar: string | null; contrato: Contrato | null };
export type ContratoRequest = { cargo: string; salarioBase: number; admissao: string };

/** Rescisão (RF27 da lista da disciplina). */
export type MotivoRescisao = 'SEM_JUSTA_CAUSA' | 'JUSTA_CAUSA' | 'PEDIDO_DE_DEMISSAO' | 'ACORDO' | 'TERMINO_DE_CONTRATO';
export type RescisaoRequest = {
  desligamentoEm: string; motivo: MotivoRescisao; avisoIndenizado: boolean; saldoFgts: number | null;
};
/** `id` nulo é uma simulação: a conta feita pelo servidor sem gravar nada. */
export type Rescisao = {
  id: string | null; vinculoId: string; nome: string; avatar: string | null; cargo: string; salarioBase: number;
  admissao: string; desligamentoEm: string; motivo: MotivoRescisao; avisoIndenizado: boolean; saldoFgts: number | null;
  diasTrabalhados: number; diasDeAviso: number; avosDeFerias: number;
  saldoSalario: number; avisoPrevio: number; feriasProporcionais: number; multaRescisoria: number; total: number;
};
