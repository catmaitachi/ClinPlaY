/**
 * Contratos da área clínica, espelhando os DTOs do Spring (`modules/clinics`,
 * `modules/exercises`, `modules/treatments`). Datas chegam como texto ISO.
 */
export type TipoVinculo = 'PACIENTE' | 'PROFISSIONAL';

export type Permissoes = {
  dono: boolean;
  adminExercicios: boolean;
  adminPacientes: boolean;
  adminProfissionais: boolean;
  adminClinica: boolean;
  adminTratamentos: boolean;
  adminAgenda: boolean;
  adminFolha: boolean;
};

export type Clinica = {
  id: string; nome: string; cnpj: string; tag: string; uf: string; cidade: string; especialidade: string;
};
export type ClinicaRequest = Omit<Clinica, 'id'>;

/** Uma clínica do ponto de vista de quem pergunta. `permissoes` só existe para a equipe. */
export type MinhaClinica = {
  clinica: Clinica;
  vinculo: TipoVinculo;
  permissoes: Permissoes | null;
};

export type Pessoa = { id: string; nome: string; email: string; avatar: string | null };

export type PacienteMembro = { id: string; usuarioId: string; nome: string; email: string; avatar: string | null };
export type ProfissionalMembro = PacienteMembro & { especialidade: string; registro: string; permissoes: Permissoes };

export type TipoSolicitacao = 'PACIENTE' | 'PROFISSIONAL' | 'EXERCICIO';
export type SituacaoSolicitacao = 'PENDENTE' | 'APROVADA' | 'RECUSADA' | 'ARQUIVADA';
export type Solicitacao = {
  id: string; tipo: TipoSolicitacao; situacao: SituacaoSolicitacao;
  clinica: { id: string; nome: string; tag: string };
  solicitante: Pessoa;
  mensagem: string | null; resposta: string | null;
  solicitadoEm: string;
  alvoId: string | null; alvoNome: string | null;
  /** Só em proposta de exercício: o conteúdo proposto (difere de `alvoId` numa edição). */
  propostaId: string | null;
};

export type EstadoConvite = 'VALIDO' | 'EXPIRADO' | 'ESGOTADO' | 'REVOGADO';
export type Convite = {
  id: string; codigo: string; tipo: TipoVinculo; criadoPor: string | null; criadoEm: string;
  expiraEm: string | null; usosMaximos: number | null; usos: number; estado: EstadoConvite;
};
export type ConviteRequest = { tipo: TipoVinculo; validadeDias: number | null; usosMaximos: number | null };
export type ConvitePublico = {
  codigo: string; clinicaNome: string; cidade: string; uf: string; especialidade: string;
  tipo: TipoVinculo; estado: EstadoConvite; tipoCompativel: boolean; jaVinculado: boolean;
};

/** `autorNome` nulo: evento causado por um paciente, ou autor que já saiu da equipe. */
export type Evento = {
  id: string; tipo: string; entidade: string; descricao: string; autorNome: string | null; quando: string;
};

export type Pagina<T> = { itens: T[]; total: number; pagina: number; porPagina: number };

export type JogoId = 'ALVO_CIRCULAR' | 'PENDULO' | 'ESCALADA' | 'EQUILIBRIO' | 'RITMO' | 'PONTARIA';
export type Jogo = { id: JogoId; nome: string; movimento: string; mede: string; categoria: string; exercicios: number };

/**
 * O `ExercicioConfig` do diagrama. vezes = séries; repeticoes por série; tempoAcao e
 * tempoSub = segundos de duas ações do exercício (ex.: contrair e relaxar);
 * tempoDescanso entre repetições; tempoIntervalo entre séries.
 */
export type Config = {
  vezes: number; repeticoes: number; tempoAcao: number; tempoSub: number;
  tempoDescanso: number; tempoIntervalo: number;
};

export type SituacaoExercicio = 'PUBLICADO' | 'PROPOSTO' | 'ARQUIVADO';
export type Exercicio = {
  id: string; nome: string; jogo: JogoId | null; descricao: string | null; urlVideo: string | null;
  config: Config; situacao: SituacaoExercicio; origemId: string | null; tratamentosAtivos: number | null;
};
export type ExercicioRequest = {
  nome: string; jogo: JogoId | null; descricao: string | null; urlVideo: string | null; config: Config;
  mensagem: string | null;
};
/** `proposta` diz se a escrita foi para a biblioteca ou virou pedido de aprovação. */
export type EscritaExercicio = { exercicio: Exercicio; proposta: boolean; solicitacaoId: string | null };

/** O `Lembrete` do diagrama: do que o paciente é lembrado. */
export type Lembrete = { sequencia: boolean; exercicios: boolean };

export type Prescricao = {
  id: string;
  exercicio: { id: string; nome: string; jogo: JogoId | null; urlVideo: string | null };
  customizacao: Config; observacao: string | null;
};
/** Finalizado = progressão em 100% (o diagrama não tem status). */
export type Tratamento = {
  id: string; paciente: Pessoa; profissional: Pessoa; inicio: string; progressao: number; sequencia: number;
  descricao: string | null; ultimaAcao: string | null; valor: number | null; dataRetorno: string | null;
  finalizado: boolean; lembrete: Lembrete; prescricoes: Prescricao[];
};
export type TratamentoResumo = {
  id: string; pacienteId: string; pacienteNome: string; pacienteAvatar: string | null;
  profissionalNome: string; descricao: string | null; inicio: string; progressao: number;
  finalizado: boolean; dataRetorno: string | null; exercicios: number;
};
export type SituacaoTratamento = 'EM_ANDAMENTO' | 'FINALIZADO';
export type PrescricaoRequest = {
  id: string | null; exercicioId: string; customizacao: Config; observacao: string | null;
};
export type TratamentoRequest = {
  pacienteId: string; profissionalId: string | null; inicio: string; descricao: string | null;
  valor: number | null; dataRetorno: string | null; lembrete: Lembrete; prescricoes: PrescricaoRequest[];
};

/**
 * O tratamento do lado do PACIENTE (RF07, `GET /api/clinicas/{id}/meus-tratamentos`). Outro
 * recorte que o do profissional: de quem atende vão nome, foto e especialidade, e do
 * exercício vão as instruções e o vídeo.
 */
export type ProfissionalDoTratamento = { nome: string; avatar: string | null; especialidade: string };
export type MeuTratamentoResumo = {
  id: string; descricao: string | null; inicio: string; progressao: number; finalizado: boolean;
  dataRetorno: string | null; profissional: ProfissionalDoTratamento; exercicios: number;
};
export type ExercicioPrescrito = {
  id: string; nome: string; instrucoes: string | null; urlVideo: string | null;
  jogo: { id: JogoId; nome: string; movimento: string } | null;
  /** A configuração DESTE tratamento, que pode diferir da padrão do exercício. */
  configuracao: Config; observacao: string | null;
};
export type MeuTratamento = Omit<MeuTratamentoResumo, 'exercicios'> & {
  sequencia: number; ultimaAcao: string | null; valor: number | null; exercicios: ExercicioPrescrito[];
};
