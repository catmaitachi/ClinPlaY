import { ApiError } from '../../lib/api';

const MENSAGENS: Record<string, string> = {
  ACESSO_NEGADO: 'Sua conta não tem acesso a esta ação.',
  ADMINISTRADOR_SOMENTE_LEITURA: 'Contas de administrador podem ser apenas consultadas.',
  CREDENCIAIS_ADMIN_INDISPONIVEIS: 'Criação de contas e recuperação de senha estão indisponíveis. Contate o responsável pelo sistema.',
  CREDENCIAIS_ADMIN_FALHOU: 'Não foi possível enviar o e-mail. Confira o endereço e tente novamente.',
  EMAIL_EM_USO: 'Este e-mail já está em uso.',
  REGISTRO_EM_USO: 'Este registro profissional já está em uso.',
  REGISTRO_VERIFICADO: 'O registro e o conselho de um profissional verificado não podem ser alterados.',
  CONFLITO: 'Este código ou cadastro já está em uso. Escolha outro.',
  PERFIL_NAO_ENCONTRADO: 'Esta conta não está mais disponível. Atualize a lista.',
  CUPOM_NAO_ENCONTRADO: 'Este cupom não está mais disponível. Atualize a lista.',
  DADOS_INVALIDOS: 'Confira os campos informados e tente novamente.',
};
export function mensagemAdmin(erro: unknown) {
  if (erro instanceof ApiError) {
    if (erro.codigo === 'DADOS_INVALIDOS' && erro.campos) return Object.values(erro.campos).join(' ');
    return MENSAGENS[erro.codigo] ?? 'Não foi possível concluir a operação. Tente novamente.';
  }
  return 'Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.';
}
