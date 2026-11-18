import { ACOES_PADRAO, type AcoesDoExercicio, type ConfiguracaoDeTempos } from '../minijogos/roteiro.ts';
import type { FolhaDoMundo } from './folha.ts';
import { paraISO, type Dia } from './regras/dias.ts';
import type { Permissao, TipoDeEvento } from '../../features/clinicas/types.ts';
import type { SituacaoDoAcompanhamento } from '../../features/acompanhamentos/types.ts';
import type { SituacaoDaConsulta } from '../../features/agenda/types.ts';
import type { MetodoPagamento, StatusPagamento } from '../../features/pagamentos/types.ts';
import { POSICOES_PRONTAS, type Posicao } from '../../features/clinicas/posicoes.ts';

/*
 * O mundo da demonstração (spec/frontend/demo.md, "Personagens e dados"). Tudo
 * inventado. Os dias são relativos a hoje, para a demo nunca envelhecer: quem
 * monta passa `hoje` e cada data é `hoje + deslocamento`.
 *
 * É o "banco" da API de demonstração: as telas nunca leem daqui, só da API.
 */

/** `avatar` é a foto que a pessoa subiu; o modo seguro a esconde do profissional (IDE-18). */
/**
 * Uma pessoa da demo. `semConta`: o paciente que a clínica cadastrou só com nome e contato
 * (CLI-L1); ele não entra, e `email` ou `telefone` podem vir vazios (só dígitos no telefone,
 * como o servidor guarda).
 */
export type Pessoa = { id: string; nome: string; email: string; telefone: string; nascimento: string; avatar?: string; semConta?: boolean };

/** Na demo, a foto é uma silhueta em SVG: o bastante para ver o modo seguro trocar a do paciente pelas iniciais. */
const retrato = (fundo: string, pele: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${fundo}"/><circle cx="32" cy="25" r="11" fill="${pele}"/><path d="M11 64c2-13 10-20 21-20s19 7 21 20z" fill="${pele}"/></svg>`,
  )}`;

export type Clinica = {
  id: string;
  nome: string;
  especialidade: string;
  cidade: string;
  uf: string;
  /** Opcional (CLI-Q1): muito profissional atende sem CNPJ. */
  cnpj: string | null;
  tag: string;
  /** Aparece na busca de clínicas (CLI-06). */
  publica: boolean;
  fuso: string;
};

export type VinculoProfissional = {
  id: string;
  clinicaId: string;
  pessoaId: string;
  responsavel: boolean;
  permissoes: Permissao[];
  ativo: boolean;
  desde: Dia;
};

/** A passagem de posse da clínica (CLI-Q2): só muda o responsável no aceite (CLI-A12). */
export type PosseDoMundo = {
  id: string;
  clinicaId: string;
  deVinculoId: string;
  paraVinculoId: string;
  situacao: 'PENDENTE' | 'ACEITA' | 'RECUSADA' | 'CANCELADA';
  em: Dia;
};

/** O vínculo de um paciente com a clínica. Desativado, a pessoa perde o acesso e os acompanhamentos ficam suspensos (CLI-Q6). */
export type VinculoPaciente = { id: string; clinicaId: string; pacienteId: string; ativo: boolean; desde: Dia };

export type Exercicio = {
  id: string;
  clinicaId: string;
  nome: string;
  instrucoes: string;
  minijogo: 'BOLHA' | 'DASH';
  cuidados: string | null;
  /** Link do YouTube ou do Vimeo. Na demo nenhum tem: um link inventado mostraria um vídeo de verdade de outra pessoa. */
  video: string | null;
  /** Os tempos recomendados, que a prescrição copia (EXE-Q4). */
  tempos: ConfiguracaoDeTempos;
  /** O que a tela diz na ida e na volta; a prescrição copia como os tempos. */
  acoes: AcoesDoExercicio;
  intervalo: number;
  posicao: Posicao | null;
  /** Excluído depois de prescrito: some da biblioteca e segue valendo onde já está (EXE-Q3). */
  arquivado?: boolean;
};

export type Acompanhamento = {
  id: string;
  clinicaId: string;
  pacienteId: string;
  profissionalId: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  inicio: Dia;
  /** Preço em reais (PAG-01); ausente é sem preço. */
  preco?: number | null;
  /** Desde quando espera o pagamento: os 7 dias contam daqui (PAG-Q9). */
  aguardandoDesde?: Dia;
};

/** Um convite (CLI-L1): o link com código que o sistema manda ao contato da pessoa. */
export type ConviteDoMundo = {
  id: string;
  codigo: string;
  clinicaId: string;
  papel: 'PACIENTE' | 'PROFISSIONAL';
  /** O paciente sem conta que o convite liga à conta de quem aceitar; nulo no de profissional. */
  vinculoPacienteId: string | null;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  criadoPor: string;
  expiraEm: Dia;
  /** ISO; nulo enquanto nada saiu. */
  enviadoEm: string | null;
  envio: string | null;
  aceito: boolean;
};

/**
 * Uma consulta da agenda (spec de agenda, AGE-L1 a AGE-L5): o paciente é sempre um vínculo
 * da clínica, com ou sem conta (CLI-L1); o acompanhamento é opcional. `hora` é `HH:MM`.
 */
export type ConsultaDoMundo = {
  id: string;
  clinicaId: string;
  vinculoProfissionalId: string;
  vinculoPacienteId: string;
  acompanhamentoId: string | null;
  dia: Dia;
  hora: string;
  duracaoMin: number;
  situacao: SituacaoDaConsulta;
};

/** Uma faixa de atendimento (AGE-01): `diaSemana` de 1 (segunda) a 7 (domingo). */
export type FaixaDoMundo = { id: string; vinculoProfissionalId: string; diaSemana: number; inicio: string; fim: string; duracaoMin: number };

export type Prescricao = {
  id: string;
  acompanhamentoId: string;
  exercicioId: string;
  config: ConfiguracaoDeTempos;
  acoes: AcoesDoExercicio;
  intervalo: number;
  posicao: Posicao | null;
  inicio: Dia;
  objetivo: string | null;
};

export type Execucao = {
  id: string;
  prescricaoId: string;
  dia: Dia;
  dificuldade: number | null;
  observacao: string | null;
  vistoPeloProfissional: boolean;
  /** Hora local `HH:MM`, quando conhecida: só as de hoje a têm, para o trilho ao vivo. */
  hora?: string;
};

export type Solicitacao = { id: string; clinicaId: string; nome: string; tipo: 'PACIENTE' | 'PROFISSIONAL'; em: Dia };

/** Um pedido de vínculo que uma pessoa da demo fez a outra clínica (CLI-09). */
export type PedidoEnviado = { id: string; clinicaId: string; pessoaId: string; em: Dia };

/** Um evento do histórico: "[autor] [acao] [alvo]", com o alvo apontando para o vínculo ou o exercício. */
export type Evento = {
  id: string;
  clinicaId: string;
  dia: Dia;
  hora: string;
  tipo: TipoDeEvento;
  autorId: string;
  acao: string;
  alvo?: { tipo: 'PACIENTE' | 'PROFISSIONAL' | 'EXERCICIO' | 'TRATAMENTO'; id: string | null; nome: string };
};

/** Uma cobrança no gateway simulado da demo; instantes em ISO completo. */
export type PagamentoDoMundo = {
  id: string;
  acompanhamentoId: string;
  valor: number;
  status: StatusPagamento;
  metodo: MetodoPagamento | null;
  criadoEm: string;
  expiraEm: string;
  pagoEm: string | null;
  reembolsoSolicitadoEm: string | null;
  reembolsadoEm: string | null;
};

export type Mundo = {
  hoje: Dia;
  pessoas: Pessoa[];
  clinicas: Clinica[];
  vinculos: VinculoProfissional[];
  vinculosPaciente: VinculoPaciente[];
  exercicios: Exercicio[];
  acompanhamentos: Acompanhamento[];
  consultas: ConsultaDoMundo[];
  convites: ConviteDoMundo[];
  horarios: FaixaDoMundo[];
  prescricoes: Prescricao[];
  execucoes: Execucao[];
  solicitacoes: Solicitacao[];
  pedidosEnviados: PedidoEnviado[];
  historico: Evento[];
  recordes: Record<string, number>;
  modoSeguro: Record<string, boolean>;
  folha: FolhaDoMundo;
  /** As clínicas com conta do Mercado Pago conectada, e desde quando (ISO). */
  contasDeRecebimento: Record<string, string>;
  pagamentos: PagamentoDoMundo[];
  posses: PosseDoMundo[];
  /** As preferências de lembrete de cada paciente (NOT-03); sem entrada, tudo desligado (NOT-P1). */
  lembretes: Record<string, LembretesDoMundo>;
};

/** A geral (ligados, horário, fuso) e a escolha de cada clínica, pelo id dela. */
export type LembretesDoMundo = { ligados: boolean; horario: string | null; fuso: string | null; clinicas: Record<string, boolean> };

/* Gerador pseudoaleatório com semente fixa (mulberry32): a mesma demo sempre. */
function sorteador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBSERVACOES_LEVES = ['Mais fácil que ontem.', 'Fiz sem dor.', 'Consegui manter o ritmo.', 'Tranquilo hoje.'];
const OBSERVACOES_PESADAS = ['Cansei na última série.', 'Senti um pouco no fim.', 'Precisei de pausa no descanso.', 'Mais difícil que o normal.'];

export function criarMundo(hoje: Dia): Mundo {
  const d = (deslocamento: number) => hoje + deslocamento;
  let proximoId = 1;
  const id = (prefixo: string) => `${prefixo}-${proximoId++}`;

  const pessoas: Pessoa[] = [
    { id: 'marina', nome: 'Marina Duarte', email: 'marina.duarte@exemplo.com', telefone: '(11) 98123-4567', nascimento: '1979-03-14', avatar: retrato('#cfe8df', '#b07a5c') },
    { id: 'rafael', nome: 'Rafael Moreira', email: 'rafael.moreira@exemplo.com', telefone: '(11) 97654-3210', nascimento: '1984-08-02', avatar: retrato('#d6ece4', '#a8724f') },
    { id: 'livia', nome: 'Lívia Barros', email: 'livia@exemplo.com', telefone: '(19) 99812-0045', nascimento: '1981-11-20', avatar: retrato('#ece0f0', '#c99372') },
    { id: 'caio', nome: 'Caio Tanaka', email: 'caio@exemplo.com', telefone: '(11) 99771-2030', nascimento: '1988-01-09', avatar: retrato('#e4ecd8', '#d8a882') },
    { id: 'ana', nome: 'Ana Prado', email: 'ana@exemplo.com', telefone: '(11) 98450-1122', nascimento: '1990-06-27', avatar: retrato('#f6e3d3', '#e2b08c') },
    { id: 'bruno', nome: 'Bruno Lemos', email: 'bruno@exemplo.com', telefone: '(11) 98344-9087', nascimento: '1993-04-15', avatar: retrato('#dde6ee', '#6f4a33') },
    { id: 'marcos', nome: 'Marcos Teixeira', email: 'marcos@exemplo.com', telefone: '(19) 99201-7788', nascimento: '1986-09-03', avatar: retrato('#f0e6d6', '#9a6a4a') },
    { id: 'julia', nome: 'Júlia Mendes', email: 'julia@exemplo.com', telefone: '(11) 99620-4411', nascimento: '1991-12-12', avatar: retrato('#dcebf0', '#e6bc9a') },
    { id: 'jorge', nome: 'Jorge Almeida', email: 'jorge@exemplo.com', telefone: '(11) 98777-5500', nascimento: '1962-02-28' },
    { id: 'sonia', nome: 'Sônia Ribeiro', email: 'sonia@exemplo.com', telefone: '(11) 99123-8800', nascimento: '1958-07-19' },
    { id: 'helena', nome: 'Helena Vaz', email: 'helena@exemplo.com', telefone: '(19) 98877-6655', nascimento: '1975-05-05' },
    { id: 'otavio', nome: 'Otávio Pinto', email: 'otavio@exemplo.com', telefone: '(19) 99654-3322', nascimento: '1950-10-30' },
    { id: 'lucia', nome: 'Lúcia Fernandes', email: 'lucia@exemplo.com', telefone: '(11) 99410-2277', nascimento: '1968-03-22' },
    { id: 'pedro', nome: 'Pedro Nunes', email: 'pedro@exemplo.com', telefone: '(11) 98230-6644', nascimento: '1997-08-17' },
    { id: 'eduardo', nome: 'Eduardo Farias', email: 'eduardo@exemplo.com', telefone: '(11) 98112-3409', nascimento: '1983-01-25', avatar: retrato('#dbe4f3', '#8a5a3c') },
    { id: 'gabriela', nome: 'Gabriela Nunes', email: 'gabriela@exemplo.com', telefone: '(11) 99087-1123', nascimento: '1971-09-08', avatar: retrato('#f3e6cf', '#d0a07e') },
    { id: 'tereza', nome: 'Tereza Lopes', email: 'tereza@exemplo.com', telefone: '(11) 98455-0912', nascimento: '1966-11-03', avatar: retrato('#f1dcdc', '#e0b394') },
    { id: 'carla', nome: 'Carla Mendes', email: 'carla@exemplo.com', telefone: '(11) 98761-5520', nascimento: '1987-04-02', avatar: retrato('#e6dcf3', '#c58c68') },
    // Pacientes dos outros profissionais da Clínica Movimento: a lista "Da equipe".
    { id: 'vera', nome: 'Vera Campos', email: 'vera@exemplo.com', telefone: '(11) 99302-7716', nascimento: '1964-06-11' },
    { id: 'nelson', nome: 'Nelson Rocha', email: 'nelson@exemplo.com', telefone: '(11) 98820-3391', nascimento: '1979-02-07' },
    { id: 'iris', nome: 'Íris Andrade', email: 'iris@exemplo.com', telefone: '(11) 99540-1188', nascimento: '1995-10-21' },
    // Pacientes sem conta (CLI-L1): cadastrados pela clínica só com nome e contato.
    { id: 'sc-paula', nome: 'Paula Teixeira', email: '', telefone: '11987654321', nascimento: '', semConta: true },
    { id: 'sc-caio', nome: 'Caio Nogueira', email: 'caio.nogueira@exemplo.com', telefone: '', nascimento: '', semConta: true },
    { id: 'sc-renata', nome: 'Renata Lima', email: '', telefone: '11912345678', nascimento: '', semConta: true },
  ];

  const clinicas: Clinica[] = [
    { id: 'movimento', nome: 'Clínica Movimento', especialidade: 'Ortopedia', cidade: 'São Paulo', uf: 'SP', cnpj: '12.345.678/0001-90', tag: 'movimento', publica: true, fuso: 'America/Sao_Paulo' },
    { id: 'respira', nome: 'Instituto Respira', especialidade: 'Fisioterapia respiratória', cidade: 'Campinas', uf: 'SP', cnpj: '23.456.789/0001-01', tag: 'respira', publica: true, fuso: 'America/Sao_Paulo' },
    { id: 'equilibrio', nome: 'Clínica Equilíbrio', especialidade: 'Neurofuncional', cidade: 'São Paulo', uf: 'SP', cnpj: '34.567.890/0001-12', tag: 'equilibrio', publica: false, fuso: 'America/Sao_Paulo' },
    // Clínicas em que ninguém da demo atua: o que a busca encontra (a privada não aparece).
    { id: 'vitalis', nome: 'Fisio Vitalis', especialidade: 'Ortopedia', cidade: 'Campinas', uf: 'SP', cnpj: '45.678.901/0001-23', tag: 'vitalis', publica: true, fuso: 'America/Sao_Paulo' },
    { id: 'aquarela', nome: 'Centro Aquarela', especialidade: 'Fisioterapia pediátrica', cidade: 'Santos', uf: 'SP', cnpj: '56.789.012/0001-34', tag: 'aquarela', publica: true, fuso: 'America/Sao_Paulo' },
    { id: 'reabilita', nome: 'Reabilita Sul', especialidade: 'Fisioterapia esportiva', cidade: 'Porto Alegre', uf: 'RS', cnpj: '67.890.123/0001-45', tag: 'reabilitasul', publica: true, fuso: 'America/Sao_Paulo' },
    { id: 'serena', nome: 'Espaço Serena', especialidade: 'Uroginecologia', cidade: 'São Paulo', uf: 'SP', cnpj: '78.901.234/0001-56', tag: 'serena', publica: false, fuso: 'America/Sao_Paulo' },
  ];

  const vp = (clinicaId: string, pessoaId: string, responsavel: boolean, permissoes: Permissao[], desde: number): VinculoProfissional => ({
    id: `vf-${clinicaId}-${pessoaId}`,
    clinicaId,
    pessoaId,
    responsavel,
    permissoes,
    ativo: true,
    desde: d(desde),
  });
  const vinculos: VinculoProfissional[] = [
    vp('movimento', 'rafael', true, [], -400),
    vp('movimento', 'ana', false, ['EXERCICIOS', 'PACIENTES'], -210),
    vp('movimento', 'bruno', false, [], -60),
    vp('respira', 'livia', true, [], -520),
    vp('respira', 'rafael', false, ['PACIENTES', 'AGENDA'], -180),
    vp('respira', 'marcos', false, ['EXERCICIOS'], -95),
    vp('equilibrio', 'caio', true, [], -300),
    vp('equilibrio', 'rafael', false, [], -45),
    vp('equilibrio', 'julia', false, ['ACOMPANHAMENTOS'], -120),
  ];

  const TEMPOS_PADRAO: ConfiguracaoDeTempos = { series: 2, repeticoes: 6, ida: 3, volta: 3, descanso: 15 };
  const ex = (
    clinicaId: string,
    nome: string,
    minijogo: 'BOLHA' | 'DASH',
    instrucoes: string,
    extra: { cuidados?: string; tempos?: ConfiguracaoDeTempos; acoes?: AcoesDoExercicio; intervalo?: number; posicao?: Posicao } = {},
  ): Exercicio => ({
    id: id('ex'),
    clinicaId,
    nome,
    minijogo,
    instrucoes,
    cuidados: extra.cuidados ?? null,
    video: null,
    tempos: extra.tempos ?? TEMPOS_PADRAO,
    acoes: extra.acoes ?? ACOES_PADRAO,
    intervalo: extra.intervalo ?? 1,
    posicao: extra.posicao ?? null,
  });
  const [DEITADO, SENTADO, EM_PE] = POSICOES_PRONTAS;
  const exercicios: Exercicio[] = [];
  const add = (e: Exercicio) => (exercicios.push(e), e);

  // Clínica Movimento
  const extensao = add(ex('movimento', 'Extensão de joelho sentado', 'BOLHA', 'Sentado, estique o joelho na ida e dobre devagar na volta.', {
    acoes: { ida: 'Estique', volta: 'Dobre' },
    cuidados: 'Pare se a dor passar de leve. Não trave o joelho no fim da ida.',
    tempos: { series: 3, repeticoes: 8, ida: 3, volta: 3, descanso: 20 },
    intervalo: 2,
    posicao: SENTADO,
  }));
  const ponte = add(ex('movimento', 'Ponte de glúteo', 'DASH', 'Deitado, suba o quadril na ida e desça na volta, sem tirar os pés do chão.', {
    acoes: { ida: 'Suba', volta: 'Desça' },
    cuidados: 'Não arqueie a lombar no alto. Mantenha os joelhos alinhados com os pés.',
    tempos: { series: 2, repeticoes: 6, ida: 3, volta: 2, descanso: 15 },
    intervalo: 2,
    posicao: DEITADO,
  }));
  const agachamento = add(ex('movimento', 'Agachamento na parede', 'BOLHA', 'Costas apoiadas na parede, desça na ida e suba na volta.', {
    acoes: { ida: 'Desça', volta: 'Suba' },
    cuidados: 'Desça só até onde não doer. Os joelhos não passam da ponta dos pés.',
    tempos: { series: 2, repeticoes: 5, ida: 4, volta: 3, descanso: 20 },
    intervalo: 2,
    posicao: EM_PE,
  }));
  const pendulo = add(ex('movimento', 'Pêndulo de ombro', 'DASH', 'Inclinado à frente, deixe o braço balançar de um lado ao outro.', { posicao: EM_PE }));
  const rotacao = add(ex('movimento', 'Rotação externa com elástico', 'BOLHA', 'Cotovelo junto ao corpo, gire o braço para fora na ida.', { acoes: { ida: 'Gire', volta: 'Volte' }, posicao: EM_PE }));
  const prancha = add(ex('movimento', 'Prancha apoiada', 'BOLHA', 'Apoie antebraços e joelhos, mantenha o tronco reto.', {
    acoes: { ida: 'Segure', volta: 'Solte' },
    cuidados: 'Respire durante a ida; não prenda o ar.',
    tempos: { series: 3, repeticoes: 5, ida: 4, volta: 2, descanso: 20 },
    posicao: { nome: 'Quatro apoios', icone: 'sports_gymnastics' },
  }));
  // Instituto Respira
  const diafragma = add(ex('respira', 'Respiração diafragmática', 'BOLHA', 'Mão na barriga: puxe o ar na ida, enchendo a barriga, e solte na volta.', { acoes: { ida: 'Inspire', volta: 'Expire' }, posicao: DEITADO }));
  const costal = add(ex('respira', 'Expansão costal', 'BOLHA', 'Mãos nas costelas: abra o peito na ida e solte o ar devagar na volta.', { acoes: { ida: 'Inspire', volta: 'Expire' }, posicao: SENTADO }));
  const caminhada = add(ex('respira', 'Marcha estacionária', 'DASH', 'Marche no lugar, no ritmo do play.', { posicao: EM_PE }));
  // Clínica Equilíbrio
  const unipodal = add(ex('equilibrio', 'Apoio unipodal', 'DASH', 'Perto de um apoio, fique num pé só na ida e troque na volta.', { posicao: EM_PE }));
  const marcha = add(ex('equilibrio', 'Marcha em linha', 'DASH', 'Ande em linha reta, calcanhar encostando na ponta do outro pé.', { posicao: EM_PE }));
  const olhar = add(ex('equilibrio', 'Estabilização do olhar', 'BOLHA', 'Olhe um ponto fixo e vire a cabeça devagar na ida e na volta.', { posicao: SENTADO }));

  const acompanhamentos: Acompanhamento[] = [];
  const prescricoes: Prescricao[] = [];
  const execucoes: Execucao[] = [];

  /* A agenda nasce das sementes de cada acompanhamento: a última consulta (que já passou)
     e a próxima. Desde 21/10/2026 a consulta mora na agenda, e o acompanhamento só é
     apontado por ela (AGE-L2). */
  type Semente = { ultimaConsulta: Dia | null; proximaConsulta: { dia: Dia; hora: string } | null };
  const sementes: Array<Semente & { a: Acompanhamento }> = [];
  const acomp = ({ ultimaConsulta, proximaConsulta, ...a }: Omit<Acompanhamento, 'id'> & Semente) => {
    const novo = { ...a, id: id('aco') };
    acompanhamentos.push(novo);
    sementes.push({ a: novo, ultimaConsulta, proximaConsulta });
    return novo;
  };
  const presc = (acompanhamentoId: string, exercicio: Exercicio, config: ConfiguracaoDeTempos, intervalo: number, inicio: Dia, objetivo: string | null = null) => {
    const nova = { id: id('pre'), acompanhamentoId, exercicioId: exercicio.id, config, acoes: exercicio.acoes, intervalo, posicao: exercicio.posicao, inicio, objetivo };
    prescricoes.push(nova);
    return nova;
  };
  const executou = (p: Prescricao, dias: number[], feedbacks: Array<[number | null, string | null]> = [], vistoAte = Infinity) => {
    dias.forEach((desl, i) => {
      const [dificuldade, observacao] = feedbacks[i] ?? [3, null];
      execucoes.push({
        id: id('exe'),
        prescricaoId: p.id,
        dia: d(desl),
        dificuldade,
        observacao,
        vistoPeloProfissional: desl < vistoAte,
      });
    });
  };

  /* Gera execuções de um paciente secundário: em cada dia liberado, executa com
     a chance `taxa`; a dificuldade cai de 4 para 2 ao longo do tempo. */
  const simular = (p: Prescricao, ate: number, taxa: number, semente: number, vistoAte = Infinity) => {
    const sorte = sorteador(semente);
    let liberacao = p.inicio;
    const total = Math.max(1, ate - (p.inicio - hoje));
    for (let desl = p.inicio - hoje; desl <= ate; desl++) {
      if (d(desl) < liberacao) continue;
      if (sorte() < taxa) {
        const avanco = (desl - (p.inicio - hoje)) / total;
        const dificuldade = Math.max(0, Math.min(5, Math.round(4 - 2 * avanco + (sorte() - 0.5) * 1.6)));
        const leve = dificuldade <= 2;
        const lista = leve ? OBSERVACOES_LEVES : OBSERVACOES_PESADAS;
        const observacao = sorte() < 0.45 ? lista[Math.floor(sorte() * lista.length)] : null;
        execucoes.push({ id: id('exe'), prescricaoId: p.id, dia: d(desl), dificuldade, observacao, vistoPeloProfissional: desl < vistoAte });
        liberacao = d(desl) + p.intervalo;
      } else if (d(desl) === liberacao + p.intervalo - 1) {
        liberacao = d(desl) + 1;
      }
    }
  };

  // ---- Marina, a paciente da demo. Nada feito ainda hoje. ----
  const joelho = acomp({
    clinicaId: 'movimento',
    pacienteId: 'marina',
    profissionalId: 'rafael',
    titulo: 'Reabilitação do joelho direito',
    situacao: 'ATIVO',
    inicio: d(-32),
    ultimaConsulta: d(-11),
    proximaConsulta: { dia: d(3), hora: '09:30' },
  });
  const pExtensao = presc(joelho.id, extensao, { series: 3, repeticoes: 8, ida: 3, volta: 3, descanso: 20 }, 2, d(-32), 'Ganhar a extensão completa do joelho.');
  const pPonte = presc(joelho.id, ponte, { series: 2, repeticoes: 6, ida: 3, volta: 2, descanso: 15 }, 2, d(-32), null);
  const pAgachamento = presc(joelho.id, agachamento, { series: 2, repeticoes: 5, ida: 4, volta: 3, descanso: 20 }, 2, d(-18), 'Fortalecer o quadríceps sem dor.');
  const progressoJoelho = (dias: number[]): Array<[number, string | null]> =>
    dias.map((desl) => {
      const dificuldade = desl < -22 ? 4 : desl < -10 ? 3 : 2;
      const observacao = desl === -1 ? 'Senti o joelho firme hoje.' : desl === -12 ? 'Doeu um pouco no fim da segunda série.' : null;
      return [dificuldade, observacao];
    });
  /* A semana da demo (de -6 a hoje) mostra os três estados da streak: no dia -6 ela
     perdeu dois prazos no Instituto Respira sem fazer nada; no -4, com tudo
     bloqueado pelo intervalo de 2 dias, foi folga e a sequência não quebrou
     (ENG-A05); nos demais, fez. Streak 4 hoje, nada feito ainda. */
  const diasExtensao = [-32, -30, -28, -26, -24, -21, -19, -17, -15, -13, -11, -9, -7, -5, -3, -1];
  executou(pExtensao, diasExtensao, progressoJoelho(diasExtensao), -1);
  const diasPonte = [-31, -29, -27, -25, -23, -21, -19, -17, -15, -13, -11, -9, -7, -5, -3, -1];
  executou(pPonte, diasPonte, progressoJoelho(diasPonte), -1);
  executou(pAgachamento, [-18, -16, -13, -11, -9, -7, -5, -3, -1], [[4, null], [4, null], [3, null], [3, 'Mais firme na descida.'], [3, null], [2, null], [2, null], [2, null], [2, 'Já desço mais.']], -1);

  const pulmao = acomp({
    clinicaId: 'respira',
    pacienteId: 'marina',
    profissionalId: 'livia',
    titulo: 'Reabilitação pulmonar',
    situacao: 'ATIVO',
    inicio: d(-9),
    ultimaConsulta: null,
    // Amanhã cedo: a Marina já pode confirmar a presença (AGE-A09) quando a demo abre de dia.
    proximaConsulta: { dia: d(1), hora: '10:00' },
  });
  const pDiafragma = presc(pulmao.id, diafragma, { series: 2, repeticoes: 4, ida: 4, volta: 4, descanso: 10 }, 2, d(-9), 'Respirar pela barriga sem esforço.');
  const pCostal = presc(pulmao.id, costal, { series: 2, repeticoes: 3, ida: 3, volta: 3, descanso: 8 }, 2, d(-9), null);
  executou(pDiafragma, [-5, -3, -1], [[4, 'Retomei hoje.'], [3, 'O ar vai mais fundo.'], [3, null]]);
  executou(pCostal, [-5, -3], [[4, null], [3, null]]);

  const equilibrio = acomp({
    clinicaId: 'equilibrio',
    pacienteId: 'marina',
    profissionalId: 'caio',
    titulo: 'Equilíbrio e marcha',
    situacao: 'ATIVO',
    inicio: d(-3),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(11), hora: '10:00' },
  });
  const pUnipodal = presc(equilibrio.id, unipodal, { series: 2, repeticoes: 3, ida: 3, volta: 3, descanso: 8 }, 1, d(-3), 'Ficar 6 segundos em cada pé.');
  const pMarcha = presc(equilibrio.id, marcha, { series: 3, repeticoes: 4, ida: 4, volta: 4, descanso: 15 }, 1, d(-3), null);
  executou(pUnipodal, [-3, -2, -1], [[3, null], [3, null], [2, 'Menos tontura.']]);
  executou(pMarcha, [-3, -2, -1], [[3, null], [3, null], [3, null]]);

  /* Um acompanhamento do Rafael que espera o pagamento dela (ACO-L1): os exercícios já
     estão lá, e nada libera antes do pagamento (ACO-A01). A cobrança nasce quando ela toca
     em "Pagar" (PAG-A11). */
  const propostaDaMarina = acomp({
    clinicaId: 'movimento',
    pacienteId: 'marina',
    profissionalId: 'rafael',
    titulo: 'Fortalecimento do quadril',
    situacao: 'AGUARDANDO_PAGAMENTO',
    inicio: d(0),
    ultimaConsulta: null,
    proximaConsulta: null,
    preco: 180,
    aguardandoDesde: d(-1),
  });
  presc(propostaDaMarina.id, ponte, { series: 2, repeticoes: 8, ida: 3, volta: 3, descanso: 20 }, 2, d(0), 'Firmar o quadril antes de correr.');

  // ---- Os outros pacientes do Rafael ----
  const ombro = acomp({
    clinicaId: 'movimento',
    pacienteId: 'jorge',
    profissionalId: 'rafael',
    titulo: 'Pós-operatório do ombro esquerdo',
    situacao: 'ATIVO',
    inicio: d(-26),
    ultimaConsulta: d(-2),
    proximaConsulta: null,
    // Pago por Pix no começo: é o que a lista de Recebimentos mostra na demo.
    preco: 450,
  });
  simular(presc(ombro.id, pendulo, { series: 3, repeticoes: 10, ida: 2, volta: 2, descanso: 30 }, 1, d(-26)), -1, 0.45, 11, -4);
  simular(presc(ombro.id, rotacao, { series: 3, repeticoes: 8, ida: 3, volta: 3, descanso: 30 }, 2, d(-26)), -1, 0.5, 12, -4);

  acomp({
    clinicaId: 'movimento',
    pacienteId: 'sonia',
    profissionalId: 'rafael',
    titulo: 'Lombalgia crônica',
    situacao: 'ATIVO',
    inicio: d(-1),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(6), hora: '11:00' },
  });

  /* Criado para quem ainda não tem conta (ACO-L1): a Paula foi atendida sem cadastro, e o
     Rafael já montou o acompanhamento com os exercícios. Ele espera ela entrar pelo link. */
  const daPaula = acomp({
    clinicaId: 'movimento',
    pacienteId: 'sc-paula',
    profissionalId: 'rafael',
    titulo: 'Dor no ombro direito',
    situacao: 'AGUARDANDO_PACIENTE',
    inicio: d(0),
    ultimaConsulta: null,
    proximaConsulta: null,
  });
  presc(daPaula.id, pendulo, { series: 2, repeticoes: 10, ida: 2, volta: 2, descanso: 20 }, 1, d(0), 'Soltar o ombro sem dor.');

  const asma = acomp({
    clinicaId: 'respira',
    pacienteId: 'helena',
    profissionalId: 'rafael',
    titulo: 'Asma: controle respiratório',
    situacao: 'ATIVO',
    inicio: d(-15),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(0), hora: '15:00' },
  });
  simular(presc(asma.id, diafragma, { series: 2, repeticoes: 5, ida: 4, volta: 4, descanso: 15 }, 1, d(-15)), -1, 0.7, 21, -2);
  simular(presc(asma.id, caminhada, { series: 2, repeticoes: 10, ida: 2, volta: 2, descanso: 30 }, 2, d(-15)), -1, 0.65, 22, -2);

  const dpoc = acomp({
    clinicaId: 'respira',
    pacienteId: 'otavio',
    profissionalId: 'rafael',
    titulo: 'DPOC: condicionamento',
    situacao: 'ATIVO',
    inicio: d(-40),
    ultimaConsulta: d(-12),
    proximaConsulta: { dia: d(1), hora: '08:30' },
  });
  const pCaminhadaOtavio = presc(dpoc.id, caminhada, { series: 3, repeticoes: 12, ida: 2, volta: 2, descanso: 40 }, 1, d(-40));
  simular(pCaminhadaOtavio, -1, 0.92, 31);
  simular(presc(dpoc.id, costal, { series: 2, repeticoes: 6, ida: 3, volta: 3, descanso: 20 }, 1, d(-40)), -1, 0.9, 32);

  const vestibular = acomp({
    clinicaId: 'equilibrio',
    pacienteId: 'lucia',
    profissionalId: 'rafael',
    titulo: 'Reabilitação vestibular',
    situacao: 'ATIVO',
    inicio: d(-6),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(8), hora: '14:00' },
  });
  const pOlharLucia = presc(vestibular.id, olhar, { series: 2, repeticoes: 6, ida: 3, volta: 3, descanso: 15 }, 1, d(-6));
  simular(pOlharLucia, -1, 0.85, 41, -1);
  simular(presc(vestibular.id, unipodal, { series: 2, repeticoes: 4, ida: 3, volta: 3, descanso: 10 }, 1, d(-6)), -1, 0.8, 42, -1);

  acomp({
    clinicaId: 'equilibrio',
    pacienteId: 'pedro',
    profissionalId: 'rafael',
    titulo: 'Entorse de tornozelo',
    situacao: 'FINALIZADO',
    inicio: d(-45),
    ultimaConsulta: d(-10),
    proximaConsulta: null,
  });

  const cervical = acomp({
    clinicaId: 'movimento',
    pacienteId: 'eduardo',
    profissionalId: 'rafael',
    titulo: 'Dor cervical e postura',
    situacao: 'ATIVO',
    inicio: d(-20),
    ultimaConsulta: d(-6),
    proximaConsulta: { dia: d(2), hora: '17:00' },
  });
  simular(presc(cervical.id, prancha, { series: 3, repeticoes: 5, ida: 4, volta: 2, descanso: 20 }, 1, d(-20)), -1, 0.82, 51, -3);
  simular(presc(cervical.id, rotacao, { series: 2, repeticoes: 10, ida: 2, volta: 2, descanso: 20 }, 2, d(-20)), -1, 0.8, 52, -3);

  const quadril = acomp({
    clinicaId: 'movimento',
    pacienteId: 'gabriela',
    profissionalId: 'rafael',
    titulo: 'Artrose de quadril',
    situacao: 'ATIVO',
    inicio: d(-35),
    ultimaConsulta: d(-14),
    proximaConsulta: { dia: d(0), hora: '10:30' },
  });
  simular(presc(quadril.id, agachamento, { series: 2, repeticoes: 6, ida: 4, volta: 3, descanso: 25 }, 2, d(-35)), -1, 0.78, 61);
  simular(presc(quadril.id, ponte, { series: 3, repeticoes: 8, ida: 3, volta: 2, descanso: 20 }, 1, d(-35)), -1, 0.74, 62);

  const lombar = acomp({
    clinicaId: 'movimento',
    pacienteId: 'carla',
    profissionalId: 'rafael',
    titulo: 'Lombalgia aguda',
    situacao: 'ATIVO',
    inicio: d(-12),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(9), hora: '09:00' },
  });
  simular(presc(lombar.id, prancha, { series: 2, repeticoes: 4, ida: 3, volta: 2, descanso: 20 }, 1, d(-12)), -1, 0.3, 71);
  simular(presc(lombar.id, ponte, { series: 2, repeticoes: 6, ida: 3, volta: 2, descanso: 15 }, 1, d(-12)), -1, 0.28, 72);

  // ---- Os acompanhamentos dos outros profissionais da Clínica Movimento: a lista "Da equipe" ----
  const joelhoVera = acomp({
    clinicaId: 'movimento',
    pacienteId: 'vera',
    profissionalId: 'ana',
    titulo: 'Prótese de joelho esquerdo',
    situacao: 'ATIVO',
    inicio: d(-21),
    ultimaConsulta: d(-7),
    proximaConsulta: { dia: d(4), hora: '14:30' },
  });
  simular(presc(joelhoVera.id, extensao, { series: 2, repeticoes: 8, ida: 3, volta: 3, descanso: 20 }, 1, d(-21)), -1, 0.88, 81);
  simular(presc(joelhoVera.id, agachamento, { series: 2, repeticoes: 5, ida: 4, volta: 3, descanso: 25 }, 2, d(-21)), -1, 0.8, 82);

  const ombroNelson = acomp({
    clinicaId: 'movimento',
    pacienteId: 'nelson',
    profissionalId: 'bruno',
    titulo: 'Tendinite no ombro direito',
    situacao: 'ATIVO',
    inicio: d(-16),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(5), hora: '18:00' },
  });
  simular(presc(ombroNelson.id, pendulo, { series: 2, repeticoes: 10, ida: 2, volta: 2, descanso: 20 }, 1, d(-16)), -1, 0.35, 91);

  acomp({
    clinicaId: 'movimento',
    pacienteId: 'iris',
    profissionalId: 'ana',
    titulo: 'Entorse de punho',
    situacao: 'FINALIZADO',
    inicio: d(-70),
    ultimaConsulta: d(-30),
    proximaConsulta: null,
  });

  /* O começo do dia no trilho ao vivo: duas execuções de hoje, com hora. A do
     Otávio já tem feedback; a da Lúcia ainda espera o "conte como foi". */
  execucoes.push(
    { id: id('exe'), prescricaoId: pCaminhadaOtavio.id, dia: hoje, hora: '07:42', dificuldade: 2, observacao: 'Subi a escada sem parar.', vistoPeloProfissional: false },
    { id: id('exe'), prescricaoId: pOlharLucia.id, dia: hoje, hora: '08:15', dificuldade: null, observacao: null, vistoPeloProfissional: false },
  );

  const solicitacoes: Solicitacao[] = [
    { id: id('sol'), clinicaId: 'movimento', nome: 'Renata Costa', tipo: 'PACIENTE', em: d(-1) },
    { id: id('sol'), clinicaId: 'movimento', nome: 'Diego Araújo', tipo: 'PROFISSIONAL', em: d(-3) },
    { id: id('sol'), clinicaId: 'respira', nome: 'Felipe Souza', tipo: 'PACIENTE', em: d(0) },
  ];

  /* Os vínculos de paciente saem dos tratamentos: quem tem acompanhamento numa clínica
     é paciente dela desde um pouco antes do primeiro. A Tereza está desativada,
     para a lista mostrar os dois estados. */
  const vinculosPaciente: VinculoPaciente[] = [];
  for (const a of [...acompanhamentos].sort((x, y) => x.inicio - y.inicio)) {
    if (!vinculosPaciente.some((v) => v.clinicaId === a.clinicaId && v.pacienteId === a.pacienteId)) {
      vinculosPaciente.push({ id: `vp-${a.clinicaId}-${a.pacienteId}`, clinicaId: a.clinicaId, pacienteId: a.pacienteId, ativo: true, desde: a.inicio - 2 });
    }
  }
  vinculosPaciente.push({ id: 'vp-movimento-tereza', clinicaId: 'movimento', pacienteId: 'tereza', ativo: false, desde: d(-140) });
  // Os outros dois sem conta só têm consulta: a agenda os cadastrou (AGE-L1, revista pela CLI-L1).
  vinculosPaciente.push(
    { id: 'vp-movimento-sc-caio', clinicaId: 'movimento', pacienteId: 'sc-caio', ativo: true, desde: d(-3) },
    { id: 'vp-movimento-sc-renata', clinicaId: 'movimento', pacienteId: 'sc-renata', ativo: true, desde: d(-5) },
  );

  const ev = (clinicaId: string, desl: number, hora: string, tipo: Evento['tipo'], autorId: string, acao: string, alvo?: Evento['alvo']): Evento => ({
    id: id('his'),
    clinicaId,
    dia: d(desl),
    hora,
    tipo,
    autorId,
    acao,
    alvo,
  });
  const historico: Evento[] = [
    ev('movimento', -1, '18:12', 'TRATAMENTO_PROPOSTO', 'rafael', 'propôs Lombalgia crônica para', { tipo: 'PACIENTE', id: 'vp-movimento-sonia', nome: 'Sônia Ribeiro' }),
    ev('movimento', -4, '10:40', 'EXERCICIO_CRIADO', 'ana', 'criou o exercício', { tipo: 'EXERCICIO', id: prancha.id, nome: 'Prancha apoiada' }),
    ev('movimento', -4, '09:15', 'EXERCICIO_EDITADO', 'ana', 'editou o exercício', { tipo: 'EXERCICIO', id: agachamento.id, nome: 'Agachamento na parede' }),
    ev('movimento', -9, '09:05', 'PERMISSAO_ALTERADA', 'rafael', 'deu a permissão de pacientes a', { tipo: 'PROFISSIONAL', id: 'vf-movimento-ana', nome: 'Ana Prado' }),
    ev('movimento', -12, '17:40', 'VINCULO_DESATIVADO', 'ana', 'desativou o vínculo de', { tipo: 'PACIENTE', id: 'vp-movimento-tereza', nome: 'Tereza Lopes' }),
    ev('movimento', -20, '08:30', 'VINCULO_APROVADO', 'ana', 'aprovou o vínculo de', { tipo: 'PACIENTE', id: 'vp-movimento-eduardo', nome: 'Eduardo Farias' }),
    ev('movimento', -26, '16:20', 'VINCULO_APROVADO', 'ana', 'aprovou o vínculo de', { tipo: 'PACIENTE', id: 'vp-movimento-jorge', nome: 'Jorge Almeida' }),
    ev('movimento', -60, '11:00', 'VINCULO_APROVADO', 'rafael', 'aprovou o vínculo de', { tipo: 'PROFISSIONAL', id: 'vf-movimento-bruno', nome: 'Bruno Lemos' }),
    ev('respira', -2, '11:30', 'EXERCICIO_EDITADO', 'marcos', 'editou o exercício', { tipo: 'EXERCICIO', id: caminhada.id, nome: 'Marcha estacionária' }),
    ev('respira', -9, '14:00', 'TRATAMENTO_INICIADO', 'livia', 'iniciou Reabilitação pulmonar com', { tipo: 'PACIENTE', id: 'vp-respira-marina', nome: 'Marina Duarte' }),
    ev('respira', -15, '08:45', 'VINCULO_APROVADO', 'rafael', 'aprovou o vínculo de', { tipo: 'PACIENTE', id: 'vp-respira-helena', nome: 'Helena Vaz' }),
  ];

  /* A agenda: as sementes dos acompanhamentos (a consulta só aponta para um ATIVO, como
     no servidor) e, para a tela mostrar os outros estados, duas consultas de quem não tem
     cadastro, uma confirmada e uma cancelada. */
  const consultas: ConsultaDoMundo[] = [];
  const consulta = (c: Omit<ConsultaDoMundo, 'id' | 'duracaoMin' | 'situacao' | 'acompanhamentoId'> & Partial<ConsultaDoMundo>) =>
    consultas.push({ id: id('con'), duracaoMin: 50, situacao: 'MARCADA', acompanhamentoId: null, ...c });
  for (const { a, ultimaConsulta, proximaConsulta } of sementes) {
    const base = {
      clinicaId: a.clinicaId,
      vinculoProfissionalId: `vf-${a.clinicaId}-${a.profissionalId}`,
      vinculoPacienteId: `vp-${a.clinicaId}-${a.pacienteId}`,
      acompanhamentoId: a.situacao === 'ATIVO' || a.situacao === 'FINALIZADO' ? a.id : null,
    };
    if (ultimaConsulta !== null) consulta({ ...base, dia: ultimaConsulta, hora: '09:00' });
    if (proximaConsulta) consulta({ ...base, ...proximaConsulta, acompanhamentoId: a.situacao === 'ATIVO' ? a.id : null });
  }
  consulta({ clinicaId: 'movimento', vinculoProfissionalId: 'vf-movimento-rafael', vinculoPacienteId: 'vp-movimento-sc-paula', dia: d(0), hora: '12:00', duracaoMin: 60 });
  consulta({ clinicaId: 'movimento', vinculoProfissionalId: 'vf-movimento-rafael', vinculoPacienteId: 'vp-movimento-sc-caio', dia: d(2), hora: '08:00', duracaoMin: 60 });
  consulta({ clinicaId: 'movimento', vinculoProfissionalId: 'vf-movimento-rafael', vinculoPacienteId: 'vp-movimento-sc-renata', dia: d(1), hora: '14:00', situacao: 'CANCELADA' });

  /* O convite da Paula já saiu pelo WhatsApp (na demo, ninguém recebe). Abra
     /convite/paula-demo?demo=paciente para aceitar como a paciente da demo. */
  const convites: ConviteDoMundo[] = [
    {
      id: 'cnv-paula',
      codigo: 'paula-demo',
      clinicaId: 'movimento',
      papel: 'PACIENTE',
      vinculoPacienteId: 'vp-movimento-sc-paula',
      nome: 'Paula Teixeira',
      email: null,
      telefone: '11987654321',
      criadoPor: 'rafael',
      expiraEm: d(30),
      enviadoEm: `${paraISO(d(0))}T11:05:00.000Z`,
      envio: 'WHATSAPP',
      aceito: false,
    },
  ];
  const daGabriela = consultas.find((c) => c.vinculoPacienteId === 'vp-movimento-gabriela' && c.dia === d(0));
  if (daGabriela) daGabriela.situacao = 'CONFIRMADA';

  /* As faixas do Rafael na Movimento: manhã e tarde de segunda a sexta, de 50 minutos. */
  const horarios: FaixaDoMundo[] = [1, 2, 3, 4, 5].flatMap((diaSemana) => [
    { id: id('fai'), vinculoProfissionalId: 'vf-movimento-rafael', diaSemana, inicio: '08:00', fim: '12:00', duracaoMin: 50 },
    { id: id('fai'), vinculoProfissionalId: 'vf-movimento-rafael', diaSemana, inicio: '14:00', fim: '18:00', duracaoMin: 50 },
  ]);

  return {
    hoje,
    pessoas,
    clinicas,
    vinculos,
    vinculosPaciente,
    exercicios,
    acompanhamentos,
    consultas,
    convites,
    horarios,
    prescricoes,
    execucoes,
    solicitacoes,
    pedidosEnviados: [],
    historico,
    recordes: { marina: 30 },
    modoSeguro: { rafael: false },
    folha: folhaDaMovimento(hoje, d),
    // A Movimento recebe pela plataforma; o que já começou com preço aparece pago no começo dele.
    contasDeRecebimento: { movimento: `${paraISO(d(-40))}T13:00:00.000Z` },
    posses: [],
    lembretes: {},
    pagamentos: acompanhamentos
      .filter((a) => a.preco && (a.situacao === 'ATIVO' || a.situacao === 'FINALIZADO'))
      .map((a) => {
        const em = `${paraISO(a.inicio)}T13:00:00.000Z`;
        return {
          id: `pag-${a.id}`,
          acompanhamentoId: a.id,
          valor: a.preco!,
          status: 'PAGO' as const,
          metodo: 'PIX' as const,
          criadoEm: em,
          expiraEm: `${paraISO(a.inicio + 7)}T13:00:00.000Z`,
          pagoEm: em,
          reembolsoSolicitadoEm: null,
          reembolsadoEm: null,
        };
      }),
  };
}

/**
 * A folha da Clínica Movimento, onde o Rafael é o responsável: dois contratos, um sem
 * (Bruno, para a tela mostrar o "Sem contrato") e a folha do mês aberta com alguns
 * lançamentos. Valores fictícios, identificados como tal na própria demo.
 */
function folhaDaMovimento(hoje: Dia, d: (deslocamento: number) => Dia): FolhaDoMundo {
  const competencia = paraISO(hoje).slice(0, 7);
  return {
    contratos: [
      { id: 'contrato-rafael', vinculoId: 'vf-movimento-rafael', cargo: 'Fisioterapeuta responsável', salarioBase: 6500, admissao: paraISO(d(-400)), demissao: null },
      { id: 'contrato-ana', vinculoId: 'vf-movimento-ana', cargo: 'Fisioterapeuta', salarioBase: 4200, admissao: paraISO(d(-210)), demissao: null },
    ],
    folhas: [{ id: 'folha-atual', clinicaId: 'movimento', competencia, fechada: false }],
    contracheques: [
      {
        id: 'contracheque-rafael',
        folhaId: 'folha-atual',
        vinculoId: 'vf-movimento-rafael',
        lancamentos: [
          { id: 'l-1', natureza: 'PROVENTO', categoria: 'PLANO_DE_SAUDE', descricao: null, tipo: 'FIXO', valor: 380, quantidade: 1 },
        ],
      },
      {
        id: 'contracheque-ana',
        folhaId: 'folha-atual',
        vinculoId: 'vf-movimento-ana',
        lancamentos: [
          { id: 'l-2', natureza: 'PROVENTO', categoria: 'VALE_TRANSPORTE', descricao: null, tipo: 'FIXO', valor: 220, quantidade: 1 },
          { id: 'l-3', natureza: 'PROVENTO', categoria: 'HORA_EXTRA', descricao: null, tipo: 'PERCENTUAL', valor: 150, quantidade: 6 },
          { id: 'l-4', natureza: 'DESCONTO', categoria: 'ATRASO', descricao: null, tipo: 'PERCENTUAL', valor: 100, quantidade: 25 },
        ],
      },
    ],
    rescisoes: [],
  };
}
