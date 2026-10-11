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
  vinculadoEm: string;
};

export type Pessoa = { id: string; nome: string; email: string; avatar: string | null };

export type PacienteMembro = { id: string; usuarioId: string; nome: string; email: string; avatar: string | null; vinculadoEm: string };
export type ProfissionalMembro = PacienteMembro & { especialidade: string; registro: string; permissoes: Permissoes };

export type TipoSolicitacao = 'PACIENTE' | 'PROFISSIONAL' | 'EXERCICIO';
export type SituacaoSolicitacao = 'PENDENTE' | 'APROVADA' | 'RECUSADA';
export type Solicitacao = {
  id: string; tipo: TipoSolicitacao; situacao: SituacaoSolicitacao;
  clinica: { id: string; nome: string; tag: string };
  solicitante: Pessoa;
  mensagem: string | null; resposta: string | null;
  solicitadoEm: string; respondidoEm: string | null;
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

export type Evento = {
  id: string; acao: string; entidade: string; entidadeId: string | null;
  descricao: string; autorNome: string; quando: string;
};

export type Pagina<T> = { itens: T[]; total: number; pagina: number; porPagina: number };

export type RegiaoCorporal = 'OMBRO' | 'COTOVELO' | 'PUNHO_E_MAO' | 'COLUNA' | 'QUADRIL' | 'JOELHO' | 'TORNOZELO_E_PE' | 'CORPO_TODO';
export type JogoId = 'ALVO_CIRCULAR' | 'PENDULO' | 'ESCALADA' | 'EQUILIBRIO' | 'RITMO' | 'PONTARIA';
export type Jogo = { id: JogoId; nome: string; movimento: string; mede: string; categoria: string; exercicios: number };

/** Exatamente um de `repeticoes` e `tempoSegundos` vem preenchido. */
export type Config = {
  series: number; repeticoes: number | null; tempoSegundos: number | null;
  carga: string | null; descansoSegundos: number | null;
};

export type SituacaoExercicio = 'PUBLICADO' | 'PROPOSTO' | 'ARQUIVADO';
export type Exercicio = {
  id: string; nome: string; regiao: RegiaoCorporal; equipamento: string | null; objetivo: string | null;
  urlVideo: string | null; jogo: JogoId | null; config: Config; passos: string[];
  situacao: SituacaoExercicio; origemId: string | null; autorNome: string | null;
  criadoEm: string; atualizadoEm: string; tratamentosAtivos: number | null;
};
export type ExercicioRequest = {
  nome: string; regiao: RegiaoCorporal; equipamento: string | null; objetivo: string | null;
  urlVideo: string | null; jogo: JogoId | null; config: Config; passos: string[]; mensagem: string | null;
};
/** `proposta` diz se a escrita foi para a biblioteca ou virou pedido de aprovação. */
export type EscritaExercicio = { exercicio: Exercicio; proposta: boolean; solicitacaoId: string | null };

export type StatusTratamento = 'ATIVO' | 'PAUSADO' | 'CONCLUIDO';
export type DiaSemana = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type Prescricao = {
  id: string;
  exercicio: { id: string; nome: string; regiao: RegiaoCorporal; jogo: JogoId | null; urlVideo: string | null };
  ordem: number; config: Config; dias: DiaSemana[]; observacao: string | null;
};
export type Tratamento = {
  id: string; paciente: Pessoa; pacienteVinculado: boolean; profissional: Pessoa | null;
  nome: string; objetivo: string | null; observacoes: string | null; inicio: string;
  terminoPrevisto: string | null; lembreteDiario: string | null; status: StatusTratamento;
  prescricoes: Prescricao[]; criadoEm: string; atualizadoEm: string;
};
export type TratamentoResumo = {
  id: string; nome: string; pacienteId: string; pacienteNome: string; pacienteAvatar: string | null;
  profissionalNome: string | null; status: StatusTratamento; inicio: string; terminoPrevisto: string | null;
  exercicios: number; atualizadoEm: string;
};
export type PrescricaoRequest = {
  id: string | null; exercicioId: string; config: Config; dias: DiaSemana[]; observacao: string | null;
};
export type TratamentoRequest = {
  pacienteId: string; profissionalId: string | null; nome: string; objetivo: string | null;
  observacoes: string | null; inicio: string; terminoPrevisto: string | null; lembreteDiario: string | null;
  status: StatusTratamento; prescricoes: PrescricaoRequest[];
};
