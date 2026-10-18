import type { ConfiguracaoDeTempos } from '../minijogos/roteiro.ts';
import type { Dia } from './regras/dias.ts';
import type { Permissao } from '../../features/clinicas/types.ts';
import type { SituacaoDoAcompanhamento } from '../../features/acompanhamentos/types.ts';

/*
 * O mundo da demonstração (spec/frontend/demo.md, "Personagens e dados"). Tudo
 * inventado. Os dias são relativos a hoje, para a demo nunca envelhecer: quem
 * monta passa `hoje` e cada data é `hoje + deslocamento`.
 *
 * É o "banco" da API de demonstração: as telas nunca leem daqui, só da API.
 */

export type Pessoa = { id: string; nome: string; email: string; telefone: string; nascimento: string };

export type Clinica = {
  id: string;
  nome: string;
  especialidade: string;
  cidade: string;
  uf: string;
  cnpj: string;
  tag: string;
  /** Aparece na busca de clínicas (CLI-06). */
  publica: boolean;
};

export type VinculoProfissional = { clinicaId: string; pessoaId: string; responsavel: boolean; permissoes: Permissao[] };

export type Exercicio = {
  id: string;
  clinicaId: string;
  nome: string;
  instrucoes: string;
  minijogo: 'BOLHA' | 'DASH';
};

export type Acompanhamento = {
  id: string;
  clinicaId: string;
  pacienteId: string;
  profissionalId: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  inicio: Dia;
  /** Última consulta realizada, se houve; abre o período da barra. */
  ultimaConsulta: Dia | null;
  proximaConsulta: { dia: Dia; hora: string } | null;
};

export type Prescricao = {
  id: string;
  acompanhamentoId: string;
  exercicioId: string;
  config: ConfiguracaoDeTempos;
  intervalo: number;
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

export type Evento = { id: string; clinicaId: string; dia: Dia; hora: string; quem: string; descricao: string };

export type Mundo = {
  hoje: Dia;
  pessoas: Pessoa[];
  clinicas: Clinica[];
  vinculos: VinculoProfissional[];
  exercicios: Exercicio[];
  acompanhamentos: Acompanhamento[];
  prescricoes: Prescricao[];
  execucoes: Execucao[];
  solicitacoes: Solicitacao[];
  pedidosEnviados: PedidoEnviado[];
  historico: Evento[];
  recordes: Record<string, number>;
  modoSeguro: Record<string, boolean>;
};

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
    { id: 'marina', nome: 'Marina Duarte', email: 'marina.duarte@exemplo.com', telefone: '(11) 98123-4567', nascimento: '1979-03-14' },
    { id: 'rafael', nome: 'Rafael Moreira', email: 'rafael.moreira@exemplo.com', telefone: '(11) 97654-3210', nascimento: '1984-08-02' },
    { id: 'livia', nome: 'Lívia Barros', email: 'livia@exemplo.com', telefone: '(19) 99812-0045', nascimento: '1981-11-20' },
    { id: 'caio', nome: 'Caio Tanaka', email: 'caio@exemplo.com', telefone: '(11) 99771-2030', nascimento: '1988-01-09' },
    { id: 'ana', nome: 'Ana Prado', email: 'ana@exemplo.com', telefone: '(11) 98450-1122', nascimento: '1990-06-27' },
    { id: 'bruno', nome: 'Bruno Lemos', email: 'bruno@exemplo.com', telefone: '(11) 98344-9087', nascimento: '1993-04-15' },
    { id: 'marcos', nome: 'Marcos Teixeira', email: 'marcos@exemplo.com', telefone: '(19) 99201-7788', nascimento: '1986-09-03' },
    { id: 'julia', nome: 'Júlia Mendes', email: 'julia@exemplo.com', telefone: '(11) 99620-4411', nascimento: '1991-12-12' },
    { id: 'jorge', nome: 'Jorge Almeida', email: 'jorge@exemplo.com', telefone: '(11) 98777-5500', nascimento: '1962-02-28' },
    { id: 'sonia', nome: 'Sônia Ribeiro', email: 'sonia@exemplo.com', telefone: '(11) 99123-8800', nascimento: '1958-07-19' },
    { id: 'helena', nome: 'Helena Vaz', email: 'helena@exemplo.com', telefone: '(19) 98877-6655', nascimento: '1975-05-05' },
    { id: 'otavio', nome: 'Otávio Pinto', email: 'otavio@exemplo.com', telefone: '(19) 99654-3322', nascimento: '1950-10-30' },
    { id: 'lucia', nome: 'Lúcia Fernandes', email: 'lucia@exemplo.com', telefone: '(11) 99410-2277', nascimento: '1968-03-22' },
    { id: 'pedro', nome: 'Pedro Nunes', email: 'pedro@exemplo.com', telefone: '(11) 98230-6644', nascimento: '1997-08-17' },
    { id: 'eduardo', nome: 'Eduardo Farias', email: 'eduardo@exemplo.com', telefone: '(11) 98112-3409', nascimento: '1983-01-25' },
    { id: 'gabriela', nome: 'Gabriela Nunes', email: 'gabriela@exemplo.com', telefone: '(11) 99087-1123', nascimento: '1971-09-08' },
    { id: 'carla', nome: 'Carla Mendes', email: 'carla@exemplo.com', telefone: '(11) 98761-5520', nascimento: '1987-04-02' },
  ];

  const clinicas: Clinica[] = [
    { id: 'movimento', nome: 'Clínica Movimento', especialidade: 'Ortopedia', cidade: 'São Paulo', uf: 'SP', cnpj: '12.345.678/0001-90', tag: 'movimento', publica: true },
    { id: 'respira', nome: 'Instituto Respira', especialidade: 'Fisioterapia respiratória', cidade: 'Campinas', uf: 'SP', cnpj: '23.456.789/0001-01', tag: 'respira', publica: true },
    { id: 'equilibrio', nome: 'Clínica Equilíbrio', especialidade: 'Neurofuncional', cidade: 'São Paulo', uf: 'SP', cnpj: '34.567.890/0001-12', tag: 'equilibrio', publica: false },
    // Clínicas em que ninguém da demo atua: o que a busca encontra (a privada não aparece).
    { id: 'vitalis', nome: 'Fisio Vitalis', especialidade: 'Ortopedia', cidade: 'Campinas', uf: 'SP', cnpj: '45.678.901/0001-23', tag: 'vitalis', publica: true },
    { id: 'aquarela', nome: 'Centro Aquarela', especialidade: 'Fisioterapia pediátrica', cidade: 'Santos', uf: 'SP', cnpj: '56.789.012/0001-34', tag: 'aquarela', publica: true },
    { id: 'reabilita', nome: 'Reabilita Sul', especialidade: 'Fisioterapia esportiva', cidade: 'Porto Alegre', uf: 'RS', cnpj: '67.890.123/0001-45', tag: 'reabilitasul', publica: true },
    { id: 'serena', nome: 'Espaço Serena', especialidade: 'Uroginecologia', cidade: 'São Paulo', uf: 'SP', cnpj: '78.901.234/0001-56', tag: 'serena', publica: false },
  ];

  const vinculos: VinculoProfissional[] = [
    { clinicaId: 'movimento', pessoaId: 'rafael', responsavel: true, permissoes: [] },
    { clinicaId: 'movimento', pessoaId: 'ana', responsavel: false, permissoes: ['EXERCICIOS', 'PACIENTES'] },
    { clinicaId: 'movimento', pessoaId: 'bruno', responsavel: false, permissoes: [] },
    { clinicaId: 'respira', pessoaId: 'livia', responsavel: true, permissoes: [] },
    { clinicaId: 'respira', pessoaId: 'rafael', responsavel: false, permissoes: ['PACIENTES', 'AGENDA'] },
    { clinicaId: 'respira', pessoaId: 'marcos', responsavel: false, permissoes: ['EXERCICIOS'] },
    { clinicaId: 'equilibrio', pessoaId: 'caio', responsavel: true, permissoes: [] },
    { clinicaId: 'equilibrio', pessoaId: 'rafael', responsavel: false, permissoes: [] },
    { clinicaId: 'equilibrio', pessoaId: 'julia', responsavel: false, permissoes: ['ACOMPANHAMENTOS'] },
  ];

  const ex = (clinicaId: string, nome: string, minijogo: 'BOLHA' | 'DASH', instrucoes: string): Exercicio => ({
    id: id('ex'),
    clinicaId,
    nome,
    minijogo,
    instrucoes,
  });
  const exercicios: Exercicio[] = [];
  const add = (e: Exercicio) => (exercicios.push(e), e);

  // Clínica Movimento
  const extensao = add(ex('movimento', 'Extensão de joelho sentado', 'BOLHA', 'Sentado, estique o joelho na ida e dobre devagar na volta.'));
  const ponte = add(ex('movimento', 'Ponte de glúteo', 'DASH', 'Deitado, suba o quadril na ida e desça na volta, sem tirar os pés do chão.'));
  const agachamento = add(ex('movimento', 'Agachamento na parede', 'BOLHA', 'Costas apoiadas na parede, desça na ida e suba na volta.'));
  const pendulo = add(ex('movimento', 'Pêndulo de ombro', 'DASH', 'Inclinado à frente, deixe o braço balançar de um lado ao outro.'));
  const rotacao = add(ex('movimento', 'Rotação externa com elástico', 'BOLHA', 'Cotovelo junto ao corpo, gire o braço para fora na ida.'));
  const prancha = add(ex('movimento', 'Prancha apoiada', 'BOLHA', 'Apoie antebraços e joelhos, mantenha o tronco reto.'));
  // Instituto Respira
  const diafragma = add(ex('respira', 'Respiração diafragmática', 'BOLHA', 'Mão na barriga: puxe o ar na ida, enchendo a barriga, e solte na volta.'));
  const costal = add(ex('respira', 'Expansão costal', 'BOLHA', 'Mãos nas costelas: abra o peito na ida e solte o ar devagar na volta.'));
  const caminhada = add(ex('respira', 'Marcha estacionária', 'DASH', 'Marche no lugar, no ritmo do play.'));
  // Clínica Equilíbrio
  const unipodal = add(ex('equilibrio', 'Apoio unipodal', 'DASH', 'Perto de um apoio, fique num pé só na ida e troque na volta.'));
  const marcha = add(ex('equilibrio', 'Marcha em linha', 'DASH', 'Ande em linha reta, calcanhar encostando na ponta do outro pé.'));
  const olhar = add(ex('equilibrio', 'Estabilização do olhar', 'BOLHA', 'Olhe um ponto fixo e vire a cabeça devagar na ida e na volta.'));

  const acompanhamentos: Acompanhamento[] = [];
  const prescricoes: Prescricao[] = [];
  const execucoes: Execucao[] = [];

  const acomp = (a: Omit<Acompanhamento, 'id'>) => {
    const novo = { ...a, id: id('aco') };
    acompanhamentos.push(novo);
    return novo;
  };
  const presc = (acompanhamentoId: string, exercicio: Exercicio, config: ConfiguracaoDeTempos, intervalo: number, inicio: Dia, objetivo: string | null = null) => {
    const nova = { id: id('pre'), acompanhamentoId, exercicioId: exercicio.id, config, intervalo, inicio, objetivo };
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
    proximaConsulta: { dia: d(12), hora: '16:00' },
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
  });
  simular(presc(ombro.id, pendulo, { series: 3, repeticoes: 10, ida: 2, volta: 2, descanso: 30 }, 1, d(-26)), -1, 0.45, 11, -4);
  simular(presc(ombro.id, rotacao, { series: 3, repeticoes: 8, ida: 3, volta: 3, descanso: 30 }, 2, d(-26)), -1, 0.5, 12, -4);

  acomp({
    clinicaId: 'movimento',
    pacienteId: 'sonia',
    profissionalId: 'rafael',
    titulo: 'Lombalgia crônica',
    situacao: 'PROPOSTO',
    inicio: d(-1),
    ultimaConsulta: null,
    proximaConsulta: { dia: d(6), hora: '11:00' },
  });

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

  const historico: Evento[] = [
    { id: id('his'), clinicaId: 'movimento', dia: d(-1), hora: '18:12', quem: 'Rafael Moreira', descricao: 'propôs o acompanhamento Lombalgia crônica para Sônia Ribeiro' },
    { id: id('his'), clinicaId: 'movimento', dia: d(-4), hora: '10:40', quem: 'Ana Prado', descricao: 'criou o exercício Prancha apoiada' },
    { id: id('his'), clinicaId: 'movimento', dia: d(-9), hora: '09:05', quem: 'Rafael Moreira', descricao: 'deu a Ana Prado a permissão de pacientes' },
    { id: id('his'), clinicaId: 'movimento', dia: d(-26), hora: '16:20', quem: 'Ana Prado', descricao: 'aprovou o vínculo de Jorge Almeida' },
    { id: id('his'), clinicaId: 'respira', dia: d(-2), hora: '11:30', quem: 'Marcos Teixeira', descricao: 'editou o exercício Marcha estacionária' },
    { id: id('his'), clinicaId: 'respira', dia: d(-9), hora: '14:00', quem: 'Lívia Barros', descricao: 'iniciou o acompanhamento Reabilitação pulmonar de Marina Duarte' },
    { id: id('his'), clinicaId: 'respira', dia: d(-15), hora: '08:45', quem: 'Rafael Moreira', descricao: 'aprovou o vínculo de Helena Vaz' },
  ];

  return {
    hoje,
    pessoas,
    clinicas,
    vinculos,
    exercicios,
    acompanhamentos,
    prescricoes,
    execucoes,
    solicitacoes,
    pedidosEnviados: [],
    historico,
    recordes: { marina: 30 },
    modoSeguro: { rafael: false },
  };
}
