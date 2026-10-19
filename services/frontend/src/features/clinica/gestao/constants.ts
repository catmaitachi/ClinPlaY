import type { AreaDoMapa } from '../../../components/ui/MapaDeAreas/MapaDeAreas';
import type { MinhaClinica, Permissoes } from '../types';
import type { CategoriaLancamento, MotivoRescisao, NaturezaLancamento, TipoLancamento, UnidadeLancamento } from './types';

/**
 * As áreas do gerente da clínica: uma por requisito do gerente na lista de requisitos
 * (`Artefatos/Requistos.pdf`), agrupadas pelo assunto.
 *
 * Em arquivo de dados pela regra da landing: revisar um texto ou acender uma área não deve
 * exigir abrir componente. As que ainda não existem aparecem visíveis e inertes ("Em
 * breve"), pela decisão da home do administrador: quem chega procurando "rescisão" precisa
 * saber que o lugar dela é aqui. As que já existem em outra página (pacientes, equipe,
 * histórico) levam até ela, em vez de virar uma segunda porta para a mesma coisa.
 *
 * Cada área tem a permissão que a abre, e quem não a tem NÃO vê o cartão: é a regra do
 * painel da clínica ("a ausência é a mensagem"). Dono alcança tudo.
 */
export type AreaGestao = Omit<AreaDoMapa, 'href'> & {
  /** Caminho dentro da clínica (`/gestao/folha`). Ausente enquanto a área não existe. */
  rota?: string;
  permissao: keyof Permissoes;
};

export type GrupoGestao = { id: string; titulo: string; areas: readonly AreaGestao[] };

export const GRUPOS_GESTAO: readonly GrupoGestao[] = [
  {
    id: 'folha',
    titulo: 'Folha de pagamento',
    areas: [
      { id: 'descontos', titulo: 'Descontos', descricao: 'Faltas, atrasos, adiantamentos e pensão alimentícia.', rota: '/gestao/folha', permissao: 'adminFolha' },
      { id: 'beneficios', titulo: 'Benefícios e adicionais', descricao: 'Vales, plano de saúde, horas extras e adicionais.', rota: '/gestao/folha', permissao: 'adminFolha' },
      { id: 'calculo', titulo: 'Cálculo do salário', descricao: 'Proventos, descontos legais e líquido de cada um.', rota: '/gestao/calculo', permissao: 'adminFolha' },
      { id: 'rescisoes', titulo: 'Rescisões', descricao: 'Saldo de salário, aviso prévio, férias e multa.', rota: '/gestao/rescisoes', permissao: 'adminFolha' },
      { id: 'fechamento', titulo: 'Fechar a folha', descricao: 'Encerra o mês e trava os lançamentos.', rota: '/gestao/folha', permissao: 'adminFolha' },
      { id: 'contracheques', titulo: 'Contracheque em PDF', descricao: 'O comprovante de cada profissional.', rota: '/gestao/folha', permissao: 'adminFolha' },
    ],
  },
  {
    id: 'pessoas',
    titulo: 'Pessoas',
    areas: [
      { id: 'pacientes', titulo: 'Pacientes', descricao: 'Pedidos de vínculo, convites e pacientes.', rota: '/pacientes', permissao: 'adminPacientes' },
      { id: 'equipe', titulo: 'Equipe e permissões', descricao: 'Profissionais e o que cada um pode gerir.', rota: '/equipe', permissao: 'adminProfissionais' },
    ],
  },
  {
    id: 'clinica',
    titulo: 'Clínica',
    areas: [
      { id: 'historico', titulo: 'Histórico', descricao: 'O que mudou na clínica, e quem mudou.', rota: '', permissao: 'adminClinica' },
      { id: 'horarios', titulo: 'Horários de agendamento', descricao: 'A agenda dos profissionais da clínica.', permissao: 'adminAgenda' },
      { id: 'estatisticas', titulo: 'Estatísticas', descricao: 'Pacientes, equipe e tratamentos ativos.', permissao: 'adminClinica' },
      { id: 'ranking', titulo: 'Pacientes mais ativos', descricao: 'Quem mais cumpre os exercícios.', permissao: 'dono' },
    ],
  },
];

/** Tem pelo menos uma área de gestão? É o que acende "Gestão" na navegação da clínica. */
export function temGestao(minha: MinhaClinica) {
  const p = minha.permissoes;
  return !!p && GRUPOS_GESTAO.some((g) => g.areas.some((a) => p.dono || p[a.permissao]));
}

/**
 * Como cada categoria se apresenta e o cálculo que ela costuma ter.
 *
 * O `padrao` só PREENCHE o formulário (falta = 100% do dia): quem lança pode trocar, e quem
 * calcula o total é o servidor. A natureza e a unidade espelham `CategoriaLancamento` no
 * Spring, que é quem decide de verdade.
 */
export type DefinicaoCategoria = {
  rotulo: string;
  natureza: NaturezaLancamento;
  unidade: UnidadeLancamento;
  padrao: { tipo: TipoLancamento; valor: string };
  exigeDescricao?: boolean;
};

export const CATEGORIAS: Record<CategoriaLancamento, DefinicaoCategoria> = {
  FALTA_INJUSTIFICADA: { rotulo: 'Falta injustificada', natureza: 'DESCONTO', unidade: 'DIA', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  ATRASO: { rotulo: 'Atraso', natureza: 'DESCONTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  ADIANTAMENTO_SALARIAL: { rotulo: 'Adiantamento salarial', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  PENSAO_ALIMENTICIA: { rotulo: 'Pensão alimentícia', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'PERCENTUAL', valor: '' } },
  OUTRO_DESCONTO: { rotulo: 'Outro desconto', natureza: 'DESCONTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' }, exigeDescricao: true },
  VALE_TRANSPORTE: { rotulo: 'Vale-transporte', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  VALE_REFEICAO: { rotulo: 'Vale-refeição', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  PLANO_DE_SAUDE: { rotulo: 'Plano de saúde', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  ADICIONAL_NOTURNO: { rotulo: 'Adicional noturno', natureza: 'PROVENTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '20' } },
  PERICULOSIDADE: { rotulo: 'Periculosidade', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'PERCENTUAL', valor: '30' } },
  /* Em reais: a base legal é o salário mínimo (CLT, art. 192), que o sistema não guarda. */
  INSALUBRIDADE: { rotulo: 'Insalubridade', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  COMISSAO: { rotulo: 'Comissão', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' } },
  HORA_EXTRA: { rotulo: 'Hora extra', natureza: 'PROVENTO', unidade: 'HORA', padrao: { tipo: 'PERCENTUAL', valor: '150' } },
  DECIMO_TERCEIRO: { rotulo: 'Décimo terceiro', natureza: 'PROVENTO', unidade: 'AVO', padrao: { tipo: 'PERCENTUAL', valor: '100' } },
  OUTRO_PROVENTO: { rotulo: 'Outro provento', natureza: 'PROVENTO', unidade: 'MES', padrao: { tipo: 'FIXO', valor: '' }, exigeDescricao: true },
};

export function categoriasDe(natureza: NaturezaLancamento) {
  return (Object.keys(CATEGORIAS) as CategoriaLancamento[]).filter((c) => CATEGORIAS[c].natureza === natureza);
}

/** Os rótulos de cada unidade: o que a quantidade conta, e de que é o percentual. */
export const UNIDADES: Record<UnidadeLancamento, { quantidade: string; base: string; porUnidade: string }> = {
  MES: { quantidade: 'Quantidade', base: 'do salário', porUnidade: '' },
  DIA: { quantidade: 'Dias', base: 'do dia', porUnidade: 'por dia' },
  HORA: { quantidade: 'Horas', base: 'da hora', porUnidade: 'por hora' },
  AVO: { quantidade: 'Meses (avos)', base: 'de 1/12 do salário', porUnidade: 'por avo' },
};

/** O teto do percentual, espelho do `LancamentoService`: o servidor recusa acima dele. */
export const TETO_PERCENTUAL: Record<NaturezaLancamento, number> = { DESCONTO: 100, PROVENTO: 300 };

/**
 * Os motivos de desligamento, com o que cada um pede no formulário. `aviso` e `multa`
 * espelham `MotivoRescisao` no Spring só para a tela não pedir o que não entra na conta;
 * quem decide o que é devido é o servidor, que ignora o que o motivo não usa.
 */
export const MOTIVOS: Record<MotivoRescisao, { rotulo: string; aviso: boolean; multa: boolean }> = {
  SEM_JUSTA_CAUSA: { rotulo: 'Dispensa sem justa causa', aviso: true, multa: true },
  JUSTA_CAUSA: { rotulo: 'Dispensa por justa causa', aviso: false, multa: false },
  PEDIDO_DE_DEMISSAO: { rotulo: 'Pedido de demissão', aviso: false, multa: false },
  ACORDO: { rotulo: 'Acordo entre as partes', aviso: true, multa: true },
  TERMINO_DE_CONTRATO: { rotulo: 'Fim de contrato por prazo determinado', aviso: false, multa: false },
};
