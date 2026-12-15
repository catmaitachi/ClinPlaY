/**
 * Os contratos do módulo de pagamentos, espelhando os DTOs do servidor
 * (`modules/pagamentos/dtos`). Vieram do Isaias (repositório da disciplina), com
 * "tratamento" virando "acompanhamento". Instantes chegam como texto ISO-8601.
 */
export type StatusPagamento = 'PENDENTE' | 'PAGO' | 'EXPIRADO' | 'CANCELADO' | 'REEMBOLSADO';

export type MetodoPagamento = 'PIX' | 'CARTAO' | 'SALDO_MERCADO_PAGO' | 'FORA_DA_PLATAFORMA';

/**
 * O pagamento visto pela CLÍNICA (o profissional e o responsável). Nunca traz o link de
 * pagamento, que é do paciente. `reembolsavel` diz se HÁ o que devolver pelo gateway;
 * quem PODE devolver (só o responsável) quem decide é o servidor.
 */
export type PagamentoDaClinica = {
  id: string;
  acompanhamentoId: string;
  status: StatusPagamento;
  metodo: MetodoPagamento | null;
  valor: number;
  criadoEm: string;
  expiraEm: string;
  pagoEm: string | null;
  reembolsoSolicitadoEm: string | null;
  reembolsadoEm: string | null;
  /** Dinheiro que chegou quando o sistema não esperava mais (depois do prazo ou de um "recebido por fora"). */
  recebidoForaDoFluxo: boolean;
  reembolsavel: boolean;
  modoTeste: boolean;
  /** Pagamentos A MAIS da mesma cobrança ainda não devolvidos: o responsável devolve pela plataforma. */
  pagamentosExcedentes: number;
  /** Pagamentos a mais que o Mercado Pago já confirmou como devolvidos. */
  excedentesDevolvidos: number;
  paciente: { id: string; nome: string; avatar: string | null };
  profissionalNome: string;
};

/** O pagamento visto pelo PACIENTE. O link só existe enquanto há o que pagar. */
export type MeuPagamento = {
  id: string;
  clinicaId: string;
  clinicaNome: string;
  acompanhamentoId: string;
  acompanhamentoTitulo: string;
  status: StatusPagamento;
  metodo: MetodoPagamento | null;
  valor: number;
  criadoEm: string;
  expiraEm: string;
  pagoEm: string | null;
  reembolsadoEm: string | null;
  linkDePagamento: string | null;
  modoTeste: boolean;
};

/**
 * A conta do Mercado Pago da clínica. Quem não é o responsável recebe só `disponivel` e
 * `conectada`; `detalhe` é do responsável, com a conta mascarada.
 */
export type ContaDeRecebimento = {
  disponivel: boolean;
  conectada: boolean;
  detalhe: {
    conta: string | null;
    modoTeste: boolean;
    conectadaEm: string | null;
    /** Não há conta aprovada, e a última foi revogada pelo Mercado Pago. */
    precisaReconectar: boolean;
  } | null;
};

/** Uma página da lista do servidor (`shared/dtos/Pagina`), contada a partir de 0. */
export type Pagina<T> = { itens: T[]; total: number; pagina: number; porPagina: number };
