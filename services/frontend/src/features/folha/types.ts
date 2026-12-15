/**
 * Contratos da gestão da clínica (folha de pagamento), espelhando os DTOs do Spring em
 * `modules/folha`. Valores em reais chegam como número; datas e competência, como texto
 * ISO (`2026-10-18`, `2026-10`).
 */
export type NaturezaLancamento = 'PROVENTO' | 'DESCONTO';

/** FIXO: reais por unidade. PERCENTUAL: pontos percentuais da base da unidade. */
export type TipoLancamento = 'FIXO' | 'PERCENTUAL';

/**
 * Divide o salário: o mês inteiro, um trinta avos (dia), um duzentos e vinte avos (hora), um
 * sessenta avos da hora (minuto, só o atraso) ou um doze avos.
 */
export type UnidadeLancamento = 'MES' | 'DIA' | 'HORA' | 'MINUTO' | 'AVO';

/** Descontos (RF25 da lista da disciplina). */
export type CategoriaDesconto =
  | 'FALTA_INJUSTIFICADA' | 'ATRASO' | 'ADIANTAMENTO_SALARIAL' | 'PENSAO_ALIMENTICIA' | 'OUTRO_DESCONTO';

/** Benefícios e adicionais (RF24 da lista da disciplina): três benefícios e seis adicionais, mais "outro". */
export type CategoriaProvento =
  | 'VALE_TRANSPORTE' | 'VALE_REFEICAO' | 'PLANO_DE_SAUDE'
  | 'ADICIONAL_NOTURNO' | 'PERICULOSIDADE' | 'INSALUBRIDADE' | 'COMISSAO' | 'HORA_EXTRA' | 'DECIMO_TERCEIRO'
  | 'OUTRO_PROVENTO';

export type CategoriaLancamento = CategoriaDesconto | CategoriaProvento;

/**
 * RF26: o que a linha faz com as bases do INSS, do IRRF e do FGTS. É da categoria, e vem do
 * servidor junto com cada lançamento.
 */
export type Incidencia = 'REMUNERACAO' | 'DECIMO_TERCEIRO' | 'DEDUCAO_IR' | 'NENHUMA';

export type Lancamento = {
  id: string; natureza: NaturezaLancamento; categoria: CategoriaLancamento; descricao: string | null;
  tipo: TipoLancamento; valor: number; quantidade: number;
  /** Em reais, calculado pelo servidor: o cliente não refaz a conta. */
  total: number;
  incidencia: Incidencia;
};
export type LancamentoRequest = {
  categoria: CategoriaLancamento; descricao: string | null; tipo: TipoLancamento; valor: number; quantidade: number;
};

/**
 * RF26: uma tabela progressiva aplicada, `base × aliquota − deducao = valor`. A alíquota vem em
 * pontos percentuais (7,5 é 7,5%), e `tabela` é o mês (`2026-01`) em que a tabela passou a valer.
 */
export type CalculoInss = {
  tabela: string;
  /** Antes do teto; `base` é ela já limitada a `teto`. */
  remuneracao: number; teto: number; limitadoAoTeto: boolean;
  base: number; aliquota: number; deducao: number; valor: number;
};

export type CalculoIrrf = {
  tabela: string; rendimentos: number; inss: number; pensao: number;
  /** Nulo no 13º, que só tem as deduções legais. */
  descontoSimplificado: number | null;
  /** A base saiu do desconto simplificado, por ser maior que INSS + pensão. */
  simplificado: boolean;
  base: number; aliquota: number; deducao: number;
  /** O da tabela, antes da redução da Lei 15.270/2025; `valor` é o que se desconta. */
  imposto: number; reducao: number; valor: number;
};

/** A memória de cálculo de um contracheque, toda pronta do servidor: a tela não refaz conta. */
export type Calculo = {
  /** A base do mês: salário e adicionais, menos faltas e atrasos. */
  remuneracao: number;
  inss: CalculoInss;
  irrf: CalculoIrrf;
  decimoTerceiro: { valor: number; inss: CalculoInss; irrf: CalculoIrrf } | null;
  /** `limite` é 6% do salário base; `valor`, o menor entre ele e o vale. */
  valeTransporte: { vale: number; limite: number; valor: number } | null;
  /** Depósito da clínica: não sai do líquido. */
  fgts: { base: number; aliquota: number; valor: number };
  descontosLancados: number;
  descontosLegais: number;
};

export type Contracheque = {
  id: string;
  funcionario: { vinculoId: string; nome: string; avatar: string | null };
  cargo: string; salarioBase: number;
  /** Com os descontos legais (RF26): o líquido é o final. */
  totalProventos: number; totalDescontos: number; valorLiquido: number;
  lancamentos: Lancamento[];
  calculo: Calculo;
};

export type FolhaResumo = { id: string; competencia: string; fechada: boolean };
/** Os totais são a soma dos contracheques, feita no servidor; `fgts` é o depósito da clínica. */
export type Folha = FolhaResumo & {
  contracheques: Contracheque[];
  totais: { proventos: number; descontos: number; liquido: number; fgts: number };
};

export type Contrato = { id: string; cargo: string; salarioBase: number; admissao: string; demissao: string | null };
/** Uma pessoa da equipe, com o contrato ou sem ele: a linha sem contrato é onde nasce o primeiro. */
export type Funcionario = { vinculoId: string; nome: string; avatar: string | null; contrato: Contrato | null };
export type ContratoRequest = { cargo: string; salarioBase: number; admissao: string };

/** Rescisão (RF27 da lista da disciplina). */
export type MotivoRescisao = 'SEM_JUSTA_CAUSA' | 'JUSTA_CAUSA' | 'PEDIDO_DE_DEMISSAO' | 'ACORDO' | 'TERMINO_DE_CONTRATO';
export type RescisaoRequest = {
  desligamentoEm: string; motivo: MotivoRescisao; avisoIndenizado: boolean; saldoFgts: number | null;
};
/**
 * `id` nulo é uma simulação: a conta feita pelo servidor sem gravar nada. `saldoFgts` nulo no
 * pedido é "estime pelo contrato"; na resposta, `saldoFgtsEstimado` diz se foi isso.
 */
export type Rescisao = {
  id: string | null; vinculoId: string; nome: string; avatar: string | null; cargo: string; salarioBase: number;
  admissao: string; desligamentoEm: string; motivo: MotivoRescisao; avisoIndenizado: boolean; saldoFgts: number | null;
  saldoFgtsEstimado: boolean;
  diasTrabalhados: number; diasDeAviso: number; avosDeFerias: number;
  saldoSalario: number; avisoPrevio: number; feriasProporcionais: number; multaRescisoria: number; total: number;
};
