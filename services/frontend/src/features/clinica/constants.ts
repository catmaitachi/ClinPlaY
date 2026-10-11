import type { DiaSemana, Permissoes, RegiaoCorporal, StatusTratamento, TipoSolicitacao } from './types';

/**
 * Rótulos e listas da área clínica. Em arquivo de dados, pela regra da landing: revisar
 * um texto não deve exigir abrir componente.
 */
export const REGIOES: readonly { value: RegiaoCorporal; label: string }[] = [
  { value: 'OMBRO', label: 'Ombro' }, { value: 'COTOVELO', label: 'Cotovelo' },
  { value: 'PUNHO_E_MAO', label: 'Punho e mão' }, { value: 'COLUNA', label: 'Coluna' },
  { value: 'QUADRIL', label: 'Quadril' }, { value: 'JOELHO', label: 'Joelho' },
  { value: 'TORNOZELO_E_PE', label: 'Tornozelo e pé' }, { value: 'CORPO_TODO', label: 'Corpo todo' },
];
export const ROTULO_REGIAO = Object.fromEntries(REGIOES.map((r) => [r.value, r.label])) as Record<RegiaoCorporal, string>;

/** Sugestões do campo de equipamento. É texto livre: a lista só poupa digitação. */
export const EQUIPAMENTOS = ['Nenhum', 'Faixa elástica', 'Halter', 'Caneleira', 'Bola suíça', 'Bastão', 'Step', 'Colchonete'];

export const STATUS_TRATAMENTO: readonly { value: StatusTratamento; label: string }[] = [
  { value: 'ATIVO', label: 'Ativo' }, { value: 'PAUSADO', label: 'Pausado' }, { value: 'CONCLUIDO', label: 'Concluído' },
];
export const ROTULO_STATUS = Object.fromEntries(STATUS_TRATAMENTO.map((s) => [s.value, s.label])) as Record<StatusTratamento, string>;

/** A semana começa na segunda, como no protótipo (S T Q Q S S D). */
export const DIAS: readonly { value: DiaSemana; curto: string; nome: string }[] = [
  { value: 'MONDAY', curto: 'S', nome: 'Segunda' }, { value: 'TUESDAY', curto: 'T', nome: 'Terça' },
  { value: 'WEDNESDAY', curto: 'Q', nome: 'Quarta' }, { value: 'THURSDAY', curto: 'Q', nome: 'Quinta' },
  { value: 'FRIDAY', curto: 'S', nome: 'Sexta' }, { value: 'SATURDAY', curto: 'S', nome: 'Sábado' },
  { value: 'SUNDAY', curto: 'D', nome: 'Domingo' },
];

export const ROTULO_SOLICITACAO: Record<TipoSolicitacao, string> = {
  PACIENTE: 'Quer ser paciente', PROFISSIONAL: 'Quer entrar na equipe', EXERCICIO: 'Proposta de exercício',
};

/**
 * As permissões, na ordem em que aparecem na tela de equipe. `adminAgenda` e
 * `adminFolha` ficam de fora: são guardadas pelo backend, mas nada as usa ainda, e um
 * interruptor que não muda nada seria uma mentira na tela.
 */
export const PERMISSOES: readonly { chave: keyof Permissoes; rotulo: string; descricao: string }[] = [
  { chave: 'dono', rotulo: 'Dono', descricao: 'Tudo, inclusive excluir a clínica e passar a posse.' },
  { chave: 'adminClinica', rotulo: 'Clínica', descricao: 'Editar os dados da clínica e ler o histórico.' },
  { chave: 'adminPacientes', rotulo: 'Pacientes', descricao: 'Aprovar, convidar e desvincular pacientes.' },
  { chave: 'adminProfissionais', rotulo: 'Equipe', descricao: 'Aprovar, convidar e gerenciar profissionais.' },
  { chave: 'adminExercicios', rotulo: 'Exercícios', descricao: 'Editar a biblioteca e aprovar propostas.' },
  { chave: 'adminTratamentos', rotulo: 'Tratamentos', descricao: 'Ver e gerenciar os tratamentos de todos.' },
];

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR',
  'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

/** Chave do convite pendente na aba. Ver `features/clinica/convitePendente.ts`. */
export const CHAVE_CONVITE_PENDENTE = 'clinplay:convite-pendente';
