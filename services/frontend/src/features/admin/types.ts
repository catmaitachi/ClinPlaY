/** Conselho como `GET /api/admin/conselhos` o devolve. */
export type ConselhoAdmin = {
  id: string;
  nome: string;
  numero: string;
  uf: string;
  /**
   * Quantos fisioterapeutas estão vinculados. Vem CONTADO do servidor a cada
   * leitura, e não de uma coluna de total no conselho: número guardado é número
   * que envelhece, e o pior defeito possível desta tela é uma estatística que
   * ninguém consegue provar errada.
   */
  fisioterapeutas: number;
};

/** Corpo de criação e de edição. O PUT substitui, então os dois são iguais. */
export type ConselhoRequest = {
  nome: string;
  numero: string;
  uf: string;
};

export type PaginaAdmin<T> = { itens: T[]; total: number; pagina: number; porPagina: number; credenciaisConfiguradas?: boolean };
export type UsuarioResumo = Pick<import('../auth/types').Perfil, 'id' | 'nome' | 'email' | 'papel' | 'status' | 'desabilitadoEm'> & { criadoEm: string | null };
export type PerfilAdminRequest = {
  tipo: import('../auth/types').Papel;
  nome: string; telefone: string; nascimento: string;
  registro?: string; especialidade?: string; conselhoId?: string;
};
export type CupomRequest = {
  codigo: string; descricao: string; tipo: 'PERCENTUAL' | 'VALOR_FIXO'; desconto: number;
  inicio: string | null; fim: string | null; limiteTotal: number | null; limitePorClinica: number | null;
  ativo: boolean; planos: string[];
};
export type Cupom = CupomRequest & { id: string; situacao: 'ATIVO' | 'AGENDADO' | 'EXPIRADO' | 'DESATIVADO' };
export type EstatisticasUsuarios = {
  totais: { total: number; ativos: number; bloqueados: number; inativos: number; desabilitados: number };
  porPapel: { papel: import('../auth/types').Papel; total: number }[];
  cadastros: { mes: string; total: number }[];
  inicio: string; fim: string;
  /**
   * As clínicas e os acompanhamentos do sistema, contados na leitura (ADM-Q4). `null`
   * quando o servidor ainda não conta: a tela diz que não há dado, nunca zero (ADM-11).
   */
  clinicas: { total: number; ativas: number; desativadas: number; profissionais: number; pacientes: number } | null;
  acompanhamentosAtivos: number | null;
};

/** A situação da assinatura de uma clínica (spec/modulos/assinaturas.md). */
export type SituacaoAssinatura = 'AGUARDANDO_PAGAMENTO' | 'ATIVA' | 'EM_ATRASO' | 'VENCIDA' | 'CANCELADA';

/**
 * Uma clínica como `GET /api/admin/clinicas` a devolve: o cadastro, o plano, a situação e
 * as contagens, e nada de dado de saúde nem nome de paciente (ADM-Q2).
 */
export type ClinicaAdmin = {
  id: string;
  nome: string;
  tag: string;
  especialidade: string;
  cidade: string;
  uf: string;
  cnpj: string | null;
  publica: boolean;
  criadaEm: string | null;
  /** Preenchida, a clínica está desativada pelo administrador (ADM-Q3). */
  desativadaEm: string | null;
  responsavel: { nome: string; email: string } | null;
  contagens: { profissionais: number; pacientes: number; acompanhamentosAtivos: number; exercicios: number };
  /** `null` enquanto não houver assinatura (ou o servidor ainda não as tiver). */
  assinatura: { plano: string; situacao: SituacaoAssinatura; precoMensal: number } | null;
};

/** A página de clínicas diz também se desativar e reativar já estão ligados no servidor. */
export type PaginaDeClinicas = PaginaAdmin<ClinicaAdmin> & { gestaoDisponivel: boolean };

/** Uma cobrança de assinatura do mês, como a tela de receita a lista. */
export type CobrancaDeAssinatura = {
  id: string;
  clinica: { id: string; nome: string };
  plano: string;
  /** O que foi cobrado, já com o desconto do cupom. */
  valor: number;
  desconto: number;
  situacao: 'PAGA' | 'PENDENTE' | 'FALHOU';
  quando: string;
};

/**
 * A receita das assinaturas das clínicas num mês (`GET /api/admin/receita?competencia=`).
 * Sem o módulo de assinaturas no servidor, vem só `disponivel: false`, e a tela diz isso.
 */
export type ReceitaAdmin =
  | { disponivel: false }
  | {
      disponivel: true;
      /** O gateway é simulado: o dinheiro é de teste, e a tela diz (ASS-A12). */
      modoTeste: boolean;
      competencia: string;
      recebidoNoMes: number;
      descontosNoMes: number;
      cobrancasPagasNoMes: number;
      /** A soma do preço mensal das assinaturas em dia (ativas e em atraso). */
      recorrenteMensal: number;
      assinaturas: { ativas: number; emAtraso: number; aguardando: number; canceladas: number; vencidas: number };
      /** Doze meses até a competência, do mais antigo ao dela (`AAAA-MM`). */
      porMes: { mes: string; total: number }[];
      porPlano: { plano: string; assinaturas: number; recorrente: number }[];
      cobrancas: CobrancaDeAssinatura[];
    };
