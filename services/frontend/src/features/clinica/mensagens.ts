import { ApiError } from '../../lib/api';

/**
 * O código do erro decide o texto, nunca a mensagem do servidor: é o que mantém o web e
 * um futuro app dizendo a mesma coisa. Código sem tradução cai no genérico.
 */
const MENSAGENS: Record<string, string> = {
  CLINICA_NAO_ENCONTRADA: 'Clínica não encontrada. Confira a tag ou se você ainda faz parte dela.',
  SEM_PERMISSAO: 'Você não tem permissão para esta ação nesta clínica.',
  APENAS_PROFISSIONAL: 'Só fisioterapeutas podem criar clínicas.',
  PAPEL_SEM_CLINICA: 'Contas de administrador não se vinculam a clínicas.',
  TAG_EM_USO: 'Esta tag já pertence a outra clínica. Escolha outra.',
  CNPJ_EM_USO: 'Já existe uma clínica com este CNPJ.',
  JA_VINCULADO: 'Você já faz parte desta clínica.',
  SOLICITACAO_PENDENTE: 'Você já tem um pedido aguardando resposta desta clínica.',
  SOLICITACAO_NAO_ENCONTRADA: 'Esta solicitação não está mais disponível. Atualize a lista.',
  SOLICITACAO_JA_RESPONDIDA: 'Esta solicitação já foi respondida.',
  CONVITE_NAO_ENCONTRADO: 'Convite não encontrado. Confira o link.',
  CONVITE_INDISPONIVEL: 'Este convite expirou, atingiu o limite de usos ou foi revogado. Peça um novo link.',
  CONVITE_DE_OUTRO_TIPO: 'Este convite é para outro tipo de conta.',
  MEMBRO_NAO_ENCONTRADO: 'Esta pessoa não faz mais parte da clínica. Atualize a lista.',
  ULTIMO_DONO: 'A clínica precisa de pelo menos um dono. Passe a posse a outra pessoa antes.',
  APENAS_DONO: 'Só um dono pode conceder, retirar ou remover a posse da clínica.',
  EXERCICIO_NAO_ENCONTRADO: 'Este exercício não está mais disponível.',
  PROPOSTA_PENDENTE: 'Você já tem uma proposta de edição deste exercício aguardando resposta.',
  EXERCICIO_INDISPONIVEL: 'Um dos exercícios do plano saiu da biblioteca. Remova-o e tente de novo.',
  TRATAMENTO_NAO_ENCONTRADO: 'Este tratamento não está mais disponível.',
  PACIENTE_FORA_DA_CLINICA: 'Este paciente não está vinculado a esta clínica.',
  PROFISSIONAL_FORA_DA_CLINICA: 'O responsável precisa fazer parte da equipe desta clínica.',
  PACIENTE_COM_TRATAMENTOS: 'Ainda há tratamentos deste paciente na clínica. Eles precisam ser excluídos antes de o vínculo terminar.',
  PROFISSIONAL_COM_TRATAMENTOS: 'Ainda há tratamentos conduzidos por este profissional. Passe-os a outra pessoa da equipe antes de o vínculo terminar.',
  CONFLITO: 'Estes dados já estão em uso. Confira e tente novamente.',
};

export function mensagemClinica(erro: unknown) {
  if (erro instanceof ApiError) {
    if (erro.codigo === 'DADOS_INVALIDOS' && erro.campos) return Object.values(erro.campos).join(' ');
    return MENSAGENS[erro.codigo] ?? 'Não foi possível concluir a operação. Tente novamente.';
  }
  return 'Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.';
}
