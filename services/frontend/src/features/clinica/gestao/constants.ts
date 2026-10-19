import type { AreaDoMapa } from '../../../components/ui/MapaDeAreas/MapaDeAreas';
import type { MinhaClinica, Permissoes } from '../types';
import type { CategoriaLancamento, MotivoRescisao, NaturezaLancamento, TipoLancamento, UnidadeLancamento } from './types';

/**
 * As áreas do gerente da clínica, agrupadas pelo assunto. Nasceram uma por requisito do
 * gerente (`Artefatos/Requistos.pdf`), mas um cartão é uma PÁGINA, e não um requisito:
 * descontos (RF25), benefícios (RF24), fechamento (RF28) e contracheques (RF29) moram todos
 * na página da folha, e quatro cartões para o mesmo lugar só faziam a pessoa escolher entre
 * portas iguais. Viraram um.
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
      { id: 'folha', titulo: 'Folha do mês', descricao: 'Contratos, benefícios, descontos, fechamento e contracheques em PDF.', rota: '/gestao/folha', permissao: 'adminFolha' },
      { id: 'calculo', titulo: 'Cálculo do salário', descricao: 'Proventos, descontos legais e líquido de cada um.', rota: '/gestao/calculo', permissao: 'adminFolha' },
      { id: 'rescisoes', titulo: 'Rescisões', descricao: 'Calcule e registre um desligamento: as verbas saem do contrato.', rota: '/gestao/rescisoes', permissao: 'adminFolha' },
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
 * O que o formulário PEDE para cada categoria, nas palavras de quem lança. O pedido ao
 * servidor continua o mesmo (tipo, valor e quantidade); a forma só decide quais desses
 * campos a pessoa vê e quais saem prontos.
 *
 * - `valor`: um valor em reais no mês (plano de saúde, comissão).
 * - `porDia`: valor por dia e quantos dias (os vales, pagos por dia útil).
 * - `valorOuPercentual`: em reais ou em percentual do salário, à escolha.
 * - `quantidade`: só QUANTO (dias de falta, minutos de atraso, meses de 13º). O valor é 100%
 *   da unidade, e o servidor divide o salário: ninguém digita "valor por hora" de um atraso.
 * - `horas`: quantas horas e o adicional delas. Na hora extra a própria hora também é paga
 *   (`somaAHora`: 50% de adicional vira 150% da hora); no noturno a hora já está no
 *   salário, e só o adicional entra.
 */
export type FormaLancamento =
  | { tipo: 'valor' }
  | { tipo: 'porDia' }
  | { tipo: 'valorOuPercentual' }
  | { tipo: 'quantidade'; rotulo: string }
  | { tipo: 'horas'; rotulo: string; somaAHora: boolean };

/**
 * Como cada categoria se apresenta e o cálculo que ela costuma ter.
 *
 * O `padrao` só PREENCHE o formulário (falta = 100% do dia): quem calcula o total é o
 * servidor. A natureza e a unidade espelham `CategoriaLancamento` no Spring, que é quem
 * decide de verdade. A `dica` aparece embaixo dos campos quando a regra não é óbvia.
 */
export type DefinicaoCategoria = {
  rotulo: string;
  natureza: NaturezaLancamento;
  unidade: UnidadeLancamento;
  forma: FormaLancamento;
  padrao: { tipo: TipoLancamento; valor: string };
  dica?: string;
  exigeDescricao?: boolean;
};

const EM_REAIS = { tipo: 'FIXO', valor: '' } as const;

export const CATEGORIAS: Record<CategoriaLancamento, DefinicaoCategoria> = {
  FALTA_INJUSTIFICADA: {
    rotulo: 'Falta injustificada', natureza: 'DESCONTO', unidade: 'DIA',
    forma: { tipo: 'quantidade', rotulo: 'Dias de falta' }, padrao: { tipo: 'PERCENTUAL', valor: '100' },
    dica: 'Cada dia desconta um trinta avos do salário.',
  },
  ATRASO: {
    rotulo: 'Atraso', natureza: 'DESCONTO', unidade: 'MINUTO',
    forma: { tipo: 'quantidade', rotulo: 'Minutos de atraso no mês' }, padrao: { tipo: 'PERCENTUAL', valor: '100' },
    dica: 'Some os minutos do mês: o sistema calcula o valor pelo salário (a hora é o salário dividido por 220). Atrasos de até 5 minutos, no limite de 10 por dia, não se descontam (CLT, art. 58).',
  },
  ADIANTAMENTO_SALARIAL: {
    rotulo: 'Adiantamento salarial', natureza: 'DESCONTO', unidade: 'MES',
    forma: { tipo: 'valorOuPercentual' }, padrao: EM_REAIS,
  },
  PENSAO_ALIMENTICIA: {
    rotulo: 'Pensão alimentícia', natureza: 'DESCONTO', unidade: 'MES',
    forma: { tipo: 'valorOuPercentual' }, padrao: { tipo: 'PERCENTUAL', valor: '' },
    dica: 'Como a decisão judicial determina: em reais ou em percentual do salário.',
  },
  OUTRO_DESCONTO: {
    rotulo: 'Outro desconto', natureza: 'DESCONTO', unidade: 'MES',
    forma: { tipo: 'valorOuPercentual' }, padrao: EM_REAIS, exigeDescricao: true,
  },
  VALE_TRANSPORTE: {
    rotulo: 'Vale-transporte', natureza: 'PROVENTO', unidade: 'MES', forma: { tipo: 'porDia' }, padrao: EM_REAIS,
    dica: 'A parte de quem recebe, até 6% do salário, entra sozinha nos descontos legais.',
  },
  VALE_REFEICAO: { rotulo: 'Vale-refeição', natureza: 'PROVENTO', unidade: 'MES', forma: { tipo: 'porDia' }, padrao: EM_REAIS },
  PLANO_DE_SAUDE: { rotulo: 'Plano de saúde', natureza: 'PROVENTO', unidade: 'MES', forma: { tipo: 'valor' }, padrao: EM_REAIS },
  ADICIONAL_NOTURNO: {
    rotulo: 'Adicional noturno', natureza: 'PROVENTO', unidade: 'HORA',
    forma: { tipo: 'horas', rotulo: 'Horas noturnas', somaAHora: false }, padrao: { tipo: 'PERCENTUAL', valor: '20' },
    dica: 'Horas trabalhadas entre 22h e 5h. O adicional é de pelo menos 20% da hora normal.',
  },
  PERICULOSIDADE: {
    rotulo: 'Periculosidade', natureza: 'PROVENTO', unidade: 'MES',
    forma: { tipo: 'valorOuPercentual' }, padrao: { tipo: 'PERCENTUAL', valor: '30' },
    dica: 'Pela CLT, 30% do salário (art. 193).',
  },
  /* Em reais: a base legal é o salário mínimo (CLT, art. 192), que o sistema não guarda. */
  INSALUBRIDADE: {
    rotulo: 'Insalubridade', natureza: 'PROVENTO', unidade: 'MES', forma: { tipo: 'valor' }, padrao: EM_REAIS,
    dica: 'Em reais: 10%, 20% ou 40% do salário mínimo, conforme o grau (CLT, art. 192).',
  },
  COMISSAO: { rotulo: 'Comissão', natureza: 'PROVENTO', unidade: 'MES', forma: { tipo: 'valor' }, padrao: EM_REAIS },
  HORA_EXTRA: {
    rotulo: 'Hora extra', natureza: 'PROVENTO', unidade: 'HORA',
    forma: { tipo: 'horas', rotulo: 'Horas extras', somaAHora: true }, padrao: { tipo: 'PERCENTUAL', valor: '150' },
    dica: 'A hora normal é o salário dividido por 220. O adicional é de pelo menos 50%, e costuma ser 100% em domingos e feriados.',
  },
  DECIMO_TERCEIRO: {
    rotulo: 'Décimo terceiro', natureza: 'PROVENTO', unidade: 'AVO',
    forma: { tipo: 'quantidade', rotulo: 'Meses trabalhados no ano' }, padrao: { tipo: 'PERCENTUAL', valor: '100' },
    dica: 'Cada mês com 15 dias ou mais trabalhados vale um doze avos do salário.',
  },
  OUTRO_PROVENTO: {
    rotulo: 'Outro provento', natureza: 'PROVENTO', unidade: 'MES',
    forma: { tipo: 'valorOuPercentual' }, padrao: EM_REAIS, exigeDescricao: true,
  },
};

export function categoriasDe(natureza: NaturezaLancamento) {
  return (Object.keys(CATEGORIAS) as CategoriaLancamento[]).filter((c) => CATEGORIAS[c].natureza === natureza);
}

/** Os rótulos de cada unidade: o que a quantidade conta, e de que é o percentual. */
export const UNIDADES: Record<UnidadeLancamento, { quantidade: string; base: string; porUnidade: string }> = {
  MES: { quantidade: 'Quantidade', base: 'do salário', porUnidade: '' },
  DIA: { quantidade: 'Dias', base: 'do dia', porUnidade: 'por dia' },
  HORA: { quantidade: 'Horas', base: 'da hora', porUnidade: 'por hora' },
  MINUTO: { quantidade: 'Minutos', base: 'do minuto', porUnidade: 'por minuto' },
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
