import { ApiError } from '../../lib/api';
import { mensagemDeErro } from '../clinicas/api';

/**
 * Os códigos da folha de pagamento. O código decide o texto, nunca a mensagem do servidor,
 * com as exceções declaradas no backend: o teto do desconto e a competência do líquido
 * negativo ou da folha fechada, que só o servidor sabe e que transformam um aviso numa
 * instrução.
 */
const MENSAGENS: Record<string, string> = {
  FOLHA_NAO_ENCONTRADA: 'Estes pagamentos não estão mais disponíveis. Atualize a página.',
  CONTRACHEQUE_NAO_ENCONTRADO: 'Este contracheque não está mais disponível. Atualize a página.',
  LANCAMENTO_NAO_ENCONTRADO: 'Este lançamento já saiu do contracheque. Atualize a página.',
  CONTRATO_NAO_ENCONTRADO: 'Esta pessoa não tem contrato de trabalho na clínica.',
  FOLHA_FECHADA: 'Este mês já foi fechado e não aceita mais alterações.',
  COMPETENCIA_INVALIDA: 'Escolha uma competência entre janeiro de 2000 e o mês que vem.',
  SEM_CONTRATOS: 'Nenhum contrato vigora neste mês. Cadastre os contratos antes de abrir o mês.',
  CATEGORIA_INVALIDA: 'Esta categoria não pertence a este tipo de lançamento.',
  DESCRICAO_OBRIGATORIA: 'Descreva o lançamento: "outro" sozinho não diz o que ele é.',
  CONTRATO_EM_USO: 'Este contrato já entrou nos pagamentos de um mês e não pode ser excluído.',
  ADMISSAO_INVALIDA: 'A admissão precisa ser uma data entre 1950 e o ano que vem.',
  CONTRATO_ENCERRADO: 'Este contrato foi encerrado por rescisão. Para alterá-lo, desfaça a rescisão antes.',
  RESCISAO_NAO_ENCONTRADA: 'Este contrato não tem rescisão registrada. Atualize a página.',
  DESLIGAMENTO_INVALIDO: 'O desligamento precisa ser entre a admissão e daqui a 90 dias.',
  FOLHA_VAZIA: 'Este mês não tem nenhum contracheque. Inclua os contratos antes de fechar.',
};

const DO_SERVIDOR = new Set([
  'DESCONTO_EXCEDE_PROVENTOS', 'LIQUIDO_NEGATIVO', 'PERCENTUAL_INVALIDO', 'CONTRACHEQUE_COM_LANCAMENTOS',
  'DESLIGAMENTO_EM_FOLHA_FECHADA',
]);

export function mensagemDaFolha(erro: unknown) {
  if (erro instanceof ApiError) {
    if (DO_SERVIDOR.has(erro.codigo)) return erro.message;
    if (MENSAGENS[erro.codigo]) return MENSAGENS[erro.codigo];
  }
  return mensagemDeErro(erro);
}
