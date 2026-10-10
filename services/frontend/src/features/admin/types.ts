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
};
