import { ApiError } from '../../lib/api';
import { CPF_INVALIDO } from '../auth/utils/cpf';

const MENSAGENS: Record<string, string> = {
  ACESSO_NEGADO: 'Sua conta não tem acesso a esta ação.',
  ADMINISTRADOR_SOMENTE_LEITURA: 'Contas de administrador podem ser apenas consultadas.',
  NAO_E_PEDIDO_DE_ADMINISTRADOR: 'Esta conta não é um pedido de administrador. Atualize a lista.',
  CREDENCIAIS_ADMIN_INDISPONIVEIS: 'Criação de contas e recuperação de senha estão indisponíveis. Contate o responsável pelo sistema.',
  CREDENCIAIS_ADMIN_FALHOU: 'Não foi possível enviar o e-mail. Confira o endereço e tente novamente.',
  EMAIL_EM_USO: 'Este e-mail já está em uso.',
  REGISTRO_EM_USO: 'Este registro profissional já está em uso.',
  CPF_INVALIDO,
  CPF_EM_USO: 'Este CPF já está cadastrado em outra conta.',
  CONFLITO: 'Este código ou cadastro já está em uso. Escolha outro.',
  PERFIL_NAO_ENCONTRADO: 'Esta conta não está mais disponível. Atualize a lista.',
  CUPOM_NAO_ENCONTRADO: 'Este cupom não está mais disponível. Atualize a lista.',
  PLANO_NOME_EM_USO: 'Já existe um plano com este nome.',
  LIMITE_NAO_PODE_DIMINUIR: 'Este plano tem clínicas assinando: os limites só aumentam. Para reduzir, crie outro plano.',
  PLANO_PADRAO_PRECISA_SER_GRATIS: 'O plano padrão é o grátis: o preço dele é zero.',
  PLANO_PADRAO_NAO_SAI_DO_CATALOGO: 'O plano padrão é onde as clínicas começam: ele não sai do catálogo.',
  PLANO_PADRAO_OBRIGATORIO: 'Sempre há um plano padrão. Para trocar, marque outro como padrão.',
  PLANO_NAO_ENCONTRADO: 'Este plano não está mais disponível. Atualize a lista.',
  DADOS_INVALIDOS: 'Confira os campos informados e tente novamente.',
};
export function mensagemAdmin(erro: unknown) {
  if (erro instanceof ApiError) {
    if (erro.codigo === 'DADOS_INVALIDOS' && erro.campos) return Object.values(erro.campos).join(' ');
    return MENSAGENS[erro.codigo] ?? 'Não foi possível concluir a operação. Tente novamente.';
  }
  return 'Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.';
}
