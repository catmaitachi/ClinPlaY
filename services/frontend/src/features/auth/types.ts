/** Papéis de cadastro na ClinPlay. `admin` é oculto (liberado via chave secreta). */
export type Role = 'paciente' | 'fisio' | 'admin';

/** Provedores de login social oferecidos nas telas de autenticação. */
export type ProvedorSocial = 'google';

/** Papel como o backend o nomeia. */
export type Papel = 'PACIENTE' | 'FISIOTERAPEUTA' | 'ADMINISTRADOR';

/** Estado da conta decidido pelo servidor. */
export type StatusConta = 'INATIVO' | 'ATIVO' | 'BLOQUEADO';

export type Conselho = {
  id: string;
  nome: string;
  numero: string;
  uf: string;
};

export type DadosProfissionais = {
  registro: string;
  especialidade: string;
  conselho: Conselho;
  /** Falso até a validação do CPF via .GOV. */
  verificado: boolean;
};

/** Perfil como `GET /api/me` o devolve. */
export type Perfil = {
  id: string;
  email: string;
  nome: string;
  telefone: string;
  nascimento: string;
  avatar?: string;
  papel: Papel;
  status: StatusConta;
  dadosProfissionais?: DadosProfissionais;
};

/** Tradução do papel escolhido na UI para o que a API espera. */
export const PAPEL_POR_ROLE: Record<Role, Papel> = {
  paciente: 'PACIENTE',
  fisio: 'FISIOTERAPEUTA',
  admin: 'ADMINISTRADOR',
};
