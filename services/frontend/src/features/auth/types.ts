/** Papéis de cadastro na ClinPlay. `admin` é oculto (liberado via chave secreta). */
export type Role = 'paciente' | 'fisio' | 'admin';

/** Provedores de login social oferecidos nas telas de autenticação. */
export type ProvedorSocial = 'google';

/** Papel como o backend o nomeia. */
export type Papel = 'PACIENTE' | 'FISIOTERAPEUTA' | 'ADMINISTRADOR';

/** Estado da conta decidido pelo servidor. */
export type StatusConta = 'INATIVO' | 'ATIVO' | 'BLOQUEADO';

/** Escala tipográfica da raiz. Três degraus, não um número livre — ver o enum no backend. */
export type TamanhoFonte = 'PADRAO' | 'GRANDE' | 'MAIOR';

/**
 * Tema de cor. TRI-ESTADO, e é o que o separa das três preferências de acessibilidade.
 *
 * Aquelas três só LIGAM: a media query do sistema é um piso que o produto não rebaixa,
 * porque quem a configurou tem uma necessidade estabelecida. `prefers-color-scheme` não é
 * isso — é gosto, e ter o sistema no escuro e este produto no claro é escolha legítima.
 * Daí existir `SISTEMA`, e ele ser o padrão de toda conta nova.
 */
export type Tema = 'SISTEMA' | 'CLARO' | 'ESCURO';

/**
 * Preferências de apresentação da conta.
 *
 * As três de acessibilidade SOMAM com o que o sistema operacional já pede, nunca
 * substituem: quem configurou menos movimento no SO continua recebendo menos movimento
 * com o campo daqui em falso. Elas existem para quem não sabe mexer naquela configuração.
 */
export type Preferencias = {
  tamanhoFonte: TamanhoFonte;
  tema: Tema;
  reduzirMovimento: boolean;
  altoContraste: boolean;
  reduzirTransparencia: boolean;
};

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
  /**
   * RNF13: formatado (000.000.000-00), conferido pelos dígitos verificadores. Nulo só na
   * conta criada antes de o CPF ser pedido, e é esse nulo que faz a tela pedir o número.
   */
  cpf: string | null;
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
  /**
   * Dia em que o próprio dono desabilitou a conta. Ausente enquanto ela está em uso.
   *
   * É a presença deste campo, e não o status, que separa "o dono desativou" de "nunca foi
   * liberada": as duas situações compartilham `INATIVO`, e sem ele a tela de reativar e a
   * de conta em análise seriam o mesmo destino.
   */
  desabilitadoEm?: string;
  /** Dia em que o coletor pode apagar a conta. Vem calculado do servidor, nunca daqui. */
  exclusaoPrevistaEm?: string;
  preferencias: Preferencias;
  dadosProfissionais?: DadosProfissionais;
  /** Modo seguro do profissional (IDE-18); ausente para paciente e administrador. */
  modoSeguro?: boolean;
  /** Notificação só sai por contato confirmado (NOT-L1): o e-mail vem do cadastro, o telefone do código. */
  emailConfirmado?: boolean;
  telefoneConfirmado?: boolean;
  /**
   * Documentos em vigor que a conta ainda não aceitou (#78). Presente só quando há
   * pendência — e com ela o backend trava todas as outras rotas, então o
   * `ProtectedRoute` manda para `/aceitar-termos` antes de qualquer tela.
   */
  aceitesPendentes?: TipoDocumento[];
};

/** Os documentos legais versionados pelo sistema (IDE-17). */
export type TipoDocumento = 'CONSENTIMENTO_SAUDE' | 'TERMOS_DE_USO' | 'POLITICA_DE_PRIVACIDADE';

/**
 * A versão em vigor de um documento, como `GET /api/documentos/vigentes` a devolve.
 *
 * Mora aqui, e não em `documentos.ts`, porque a API de demonstração também a usa: aquele
 * arquivo importa `lib/api`, e o tipo arrastaria o cliente do Supabase para os testes dela.
 */
export type DocumentoVigente = {
  tipo: TipoDocumento;
  titulo: string;
  versao: string;
  /** Texto puro, com parágrafos separados por linha em branco. */
  conteudo: string;
  /** Instante da publicação, em ISO 8601. */
  publicadoEm: string;
};

/** Tradução do papel escolhido na UI para o que a API espera. */
export const PAPEL_POR_ROLE: Record<Role, Papel> = {
  paciente: 'PACIENTE',
  fisio: 'FISIOTERAPEUTA',
  admin: 'ADMINISTRADOR',
};
