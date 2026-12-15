/** O plano da clínica, como `GET /api/clinicas/{id}/assinatura` o devolve (entrega 2). */
export type TipoDeLimite = 'PROFISSIONAIS' | 'PACIENTES' | 'ACOMPANHAMENTOS' | 'EXERCICIOS';

export type PlanoDoCatalogo = {
  id: string;
  nome: string;
  descricao: string | null;
  precoMensal: number;
  limites: Record<TipoDeLimite, number>;
  noCatalogo: boolean;
  padrao: boolean;
  /** RF22: o plano inclui as estatísticas de várias clínicas juntas. */
  estatisticasConsolidadas: boolean;
};

export type SituacaoDaAssinatura = 'AGUARDANDO_PAGAMENTO' | 'ATIVA' | 'EM_ATRASO' | 'CANCELADA' | 'VENCIDA';

export type AssinaturaDaClinica = {
  vigente: {
    plano: PlanoDoCatalogo;
    situacao: SituacaoDaAssinatura;
    /** Até quando o ciclo pago vale; nulo no plano grátis. */
    fimDoCiclo: string | null;
    /** O que a próxima cobrança vai cobrar. */
    valorRecorrente: number;
    cobrancasComDesconto: number;
  } | null;
  /** A troca esperando o pagamento, com a página do Mercado Pago. */
  pendente: { plano: PlanoDoCatalogo; link: string | null; criadaEm: string } | null;
  uso: { tipo: TipoDeLimite; usado: number; limite: number }[];
  /** Mercado Pago em sandbox: nenhum dinheiro circula (ASS-A12). */
  modoTeste: boolean;
};

export type Cotacao = {
  precoCheio: number;
  mesGratis: boolean;
  mesesComDesconto: number;
  valorComDesconto: number;
  cupomId: string | null;
};

export type ResultadoDaTroca = { situacao: SituacaoDaAssinatura; link: string | null };
