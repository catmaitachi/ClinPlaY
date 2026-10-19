import type { Config, Permissoes, SituacaoTratamento, TipoSolicitacao } from './types';

/**
 * Rótulos e listas da área clínica. Em arquivo de dados, pela regra da landing: revisar
 * um texto não deve exigir abrir componente.
 */
export const SITUACOES_TRATAMENTO: readonly { value: SituacaoTratamento; label: string }[] = [
  { value: 'EM_ANDAMENTO', label: 'Em andamento' }, { value: 'FINALIZADO', label: 'Finalizados' },
];

/** As áreas da clínica para o PACIENTE: o painel e os tratamentos dele ali (RF07). */
export const AREAS_PACIENTE = [
  { sub: '', rotulo: 'Painel' },
  { sub: '/meus-tratamentos', rotulo: 'Meus tratamentos' },
] as const;

/**
 * Os seis campos do `ExercicioConfig`, na ordem em que a tela os pede. Os tempos estão em
 * segundos; zero quando a ação não se aplica ao exercício.
 */
export const CAMPOS_CONFIG: readonly { chave: keyof Config; rotulo: string; dica?: string; max: number; tempo: boolean }[] = [
  { chave: 'vezes', rotulo: 'Séries', max: 20, tempo: false },
  { chave: 'repeticoes', rotulo: 'Repetições por série', max: 200, tempo: false },
  { chave: 'tempoAcao', rotulo: 'Tempo da ação (s)', dica: 'ex.: contrair', max: 3600, tempo: true },
  { chave: 'tempoSub', rotulo: 'Tempo da subação (s)', dica: 'ex.: relaxar', max: 3600, tempo: true },
  { chave: 'tempoDescanso', rotulo: 'Descanso entre repetições (s)', max: 3600, tempo: true },
  { chave: 'tempoIntervalo', rotulo: 'Intervalo entre séries (s)', max: 3600, tempo: true },
];

export const ROTULO_SOLICITACAO: Record<TipoSolicitacao, string> = {
  PACIENTE: 'Quer ser paciente', PROFISSIONAL: 'Quer entrar na equipe', EXERCICIO: 'Proposta de exercício',
};

/**
 * As permissões, na ordem em que aparecem na tela de equipe. `adminAgenda` fica de fora:
 * é guardada pelo backend, mas nada a usa ainda, e um interruptor que não muda nada seria
 * uma mentira na tela. `adminFolha` entrou com a folha de pagamento (RF25).
 */
export const PERMISSOES: readonly { chave: keyof Permissoes; rotulo: string; descricao: string }[] = [
  { chave: 'dono', rotulo: 'Dono', descricao: 'Tudo, inclusive excluir a clínica e passar a posse.' },
  { chave: 'adminClinica', rotulo: 'Clínica', descricao: 'Editar os dados da clínica e ler o histórico.' },
  { chave: 'adminPacientes', rotulo: 'Pacientes', descricao: 'Aprovar, convidar e desvincular pacientes.' },
  { chave: 'adminProfissionais', rotulo: 'Equipe', descricao: 'Aprovar, convidar e gerenciar profissionais.' },
  { chave: 'adminExercicios', rotulo: 'Exercícios', descricao: 'Editar a biblioteca e aprovar propostas.' },
  { chave: 'adminTratamentos', rotulo: 'Tratamentos', descricao: 'Ver e gerenciar os tratamentos de todos.' },
  { chave: 'adminFolha', rotulo: 'Folha', descricao: 'Contratos, folha de pagamento e descontos da equipe.' },
];

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR',
  'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

/** Chave do convite pendente na aba. Ver `features/clinica/convitePendente.ts`. */
export const CHAVE_CONVITE_PENDENTE = 'clinplay:convite-pendente';
