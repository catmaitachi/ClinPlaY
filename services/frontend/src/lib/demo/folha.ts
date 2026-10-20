import { CATEGORIAS, MOTIVOS, TETO_PERCENTUAL } from '../../features/folha/constants.ts';
import { nomeDaCompetencia } from '../../features/folha/formato.ts';
import type {
  CategoriaLancamento,
  Contracheque,
  ContratoRequest,
  Folha,
  FolhaResumo,
  Funcionario,
  Lancamento,
  LancamentoRequest,
  NaturezaLancamento,
  Rescisao,
  RescisaoRequest,
} from '../../features/folha/types.ts';
import { INCIDENCIA, calcularRescisao, calcularSalario, totalDoLancamento } from './regras/folha.ts';

/**
 * A folha de pagamento na API de demonstração (módulo `folha` do servidor): contratos,
 * folha do mês, lançamentos com os descontos legais (RF26), fechamento (RF28), o
 * contracheque em PDF (RF29) e rescisões, com as mesmas recusas e os mesmos textos.
 *
 * Mora fora do `servidor.ts` porque é um módulo inteiro e isolado: o servidor só lhe
 * entrega quem é a pessoa, os vínculos da clínica e a checagem de permissão.
 */

export type ContratoDaDemo = { id: string; vinculoId: string; cargo: string; salarioBase: number; admissao: string; demissao: string | null };
/* O total e a incidência são conta e regra da categoria: saem na resposta, não ficam guardados. */
type LancamentoDaDemo = Omit<Lancamento, 'total' | 'incidencia'>;
export type ContrachequeDaDemo = {
  id: string; folhaId: string; vinculoId: string; lancamentos: LancamentoDaDemo[];
  /** Gravados no fechamento (RF28): um reajuste depois não muda o mês fechado. */
  salarioNoFechamento?: number; cargoNoFechamento?: string;
};
export type FolhaDaDemo = { id: string; clinicaId: string; competencia: string; fechada: boolean };
export type RescisaoDaDemo = RescisaoRequest & { vinculoId: string };

export type FolhaDoMundo = {
  contratos: ContratoDaDemo[];
  folhas: FolhaDaDemo[];
  contracheques: ContrachequeDaDemo[];
  rescisoes: RescisaoDaDemo[];
};

type Erro = (status: number, codigo: string, mensagem: string) => Error;

type Contexto = {
  folha: FolhaDoMundo;
  /** Recusa com 404 quem não é da clínica e com 403 quem não tem a permissão Folha. */
  exigirFolha: (clinicaId: string) => void;
  /** Os vínculos profissionais ativos da clínica, com nome e foto. */
  equipe: (clinicaId: string) => Array<{ vinculoId: string; nome: string; avatar: string | null }>;
  novoId: (prefixo: string) => string;
  erro: Erro;
};

type Rota = [string, RegExp, (m: RegExpMatchArray, corpo: unknown) => unknown];

/**
 * O PDF da demonstração: não há servidor para desenhá-lo, então se baixa um arquivo fixo,
 * gerado uma vez pelo `ContrachequePdf` do servidor com os números iniciais da Clínica
 * Movimento. A folha dela está aberta, e o arquivo sai com a faixa de prévia.
 */
const PDF_DE_EXEMPLO = '/demo/contracheque-exemplo.pdf';

const REAIS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ultimoDia = (competencia: string) => {
  const [a, m] = competencia.split('-').map(Number);
  return `${competencia}-${String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0')}`;
};

export function rotasDaFolha({ folha, exigirFolha, equipe, novoId, erro }: Contexto): Rota[] {
  const naoEncontrado = (codigo: string, mensagem: string) => erro(404, codigo, mensagem);

  const contratoDe = (vinculoId: string) => folha.contratos.find((c) => c.vinculoId === vinculoId);
  const pessoaDe = (clinicaId: string, vinculoId: string) => {
    const p = equipe(clinicaId).find((e) => e.vinculoId === vinculoId);
    if (!p) throw naoEncontrado('CONTRATO_NAO_ENCONTRADO', 'Esta pessoa não tem contrato de trabalho na clínica.');
    return p;
  };

  function funcionario(clinicaId: string, vinculoId: string): Funcionario {
    const p = pessoaDe(clinicaId, vinculoId);
    const c = contratoDe(vinculoId);
    return { ...p, contrato: c ? { id: c.id, cargo: c.cargo, salarioBase: c.salarioBase, admissao: c.admissao, demissao: c.demissao } : null };
  }

  /** O salário e a tabela da conta: os do fechamento, se a folha fechou; os do contrato, se não. */
  function contrachequeDto(clinicaId: string, cc: ContrachequeDaDemo): Contracheque {
    const p = pessoaDe(clinicaId, cc.vinculoId);
    const contrato = contratoDe(cc.vinculoId)!;
    const competencia = folha.folhas.find((x) => x.id === cc.folhaId)!.competencia;
    const salarioBase = cc.salarioNoFechamento ?? contrato.salarioBase;
    const lancamentos = cc.lancamentos.map((l) => ({
      ...l, total: totalDoLancamento(salarioBase, l), incidencia: INCIDENCIA[l.categoria],
    }));
    return {
      id: cc.id,
      funcionario: { vinculoId: p.vinculoId, nome: p.nome, avatar: p.avatar },
      cargo: cc.cargoNoFechamento ?? contrato.cargo,
      salarioBase,
      ...calcularSalario(salarioBase, competencia, lancamentos),
      lancamentos,
    };
  }

  const folhaDa = (clinicaId: string, folhaId: string) => {
    const f = folha.folhas.find((x) => x.id === folhaId && x.clinicaId === clinicaId);
    if (!f) throw naoEncontrado('FOLHA_NAO_ENCONTRADA', 'Folha de pagamento não encontrada.');
    return f;
  };

  function folhaDto(clinicaId: string, f: FolhaDaDemo): Folha {
    const contracheques = folha.contracheques
      .filter((c) => c.folhaId === f.id)
      .map((c) => contrachequeDto(clinicaId, c))
      .sort((a, b) => a.funcionario.nome.localeCompare(b.funcionario.nome, 'pt-BR'));
    /* Somados aqui, como no `FolhaResponse`: a tela não soma dinheiro. */
    const soma = (valor: (c: Contracheque) => number) => Math.round(contracheques.reduce((t, c) => t + valor(c), 0) * 100) / 100;
    return {
      id: f.id,
      competencia: f.competencia,
      fechada: f.fechada,
      contracheques,
      totais: {
        proventos: soma((c) => c.totalProventos),
        descontos: soma((c) => c.totalDescontos),
        liquido: soma((c) => c.valorLiquido),
        fgts: soma((c) => c.calculo.fgts.valor),
      },
    };
  }

  /** Contratos que vigoram em algum dia da competência. */
  const vigentes = (clinicaId: string, competencia: string) => {
    const daEquipe = new Set(equipe(clinicaId).map((e) => e.vinculoId));
    return folha.contratos.filter(
      (c) => daEquipe.has(c.vinculoId) && c.admissao <= ultimoDia(competencia) && (!c.demissao || c.demissao >= `${competencia}-01`),
    );
  };

  /** O contracheque desta clínica; `paraEscrita` recusa o de folha fechada. */
  function contrachequeDa(clinicaId: string, id: string, paraEscrita = true) {
    const cc = folha.contracheques.find((c) => c.id === id);
    const f = cc && folha.folhas.find((x) => x.id === cc.folhaId && x.clinicaId === clinicaId);
    if (!cc || !f) throw naoEncontrado('CONTRACHEQUE_NAO_ENCONTRADO', 'Contracheque não encontrado.');
    if (paraEscrita && f.fechada) throw erro(409, 'FOLHA_FECHADA', 'Esta folha já foi fechada e não aceita mais alterações.');
    return cc;
  }

  /** Os contracheques deste vínculo em folha FECHADA, com a competência de cada um. */
  const fechadosDe = (vinculoId: string) => folha.contracheques.flatMap((cc) => {
    const f = folha.folhas.find((x) => x.id === cc.folhaId);
    return cc.vinculoId === vinculoId && f?.fechada ? [{ cc, competencia: f.competencia }] : [];
  });

  /** As checagens de toda escrita de lançamento, na ordem do `LancamentoService`. */
  function validarLancamento(natureza: NaturezaLancamento, corpo: LancamentoRequest) {
    const def = CATEGORIAS[corpo.categoria as CategoriaLancamento];
    if (!def || def.natureza !== natureza) throw erro(400, 'CATEGORIA_INVALIDA', 'Esta categoria não pertence a este tipo de lançamento.');
    if (def.exigeDescricao && !corpo.descricao?.trim()) {
      throw erro(400, 'DESCRICAO_OBRIGATORIA', 'Descreva o lançamento: a categoria "outro" sozinha não diz o que ele é.');
    }
    if (corpo.tipo === 'PERCENTUAL' && corpo.valor > TETO_PERCENTUAL[natureza]) {
      throw erro(400, 'PERCENTUAL_INVALIDO', `O percentual deste lançamento vai até ${TETO_PERCENTUAL[natureza]}%.`);
    }
  }

  /** Aplica a mudança e desfaz se o líquido ficar negativo, com o texto do servidor. */
  function aplicar(clinicaId: string, cc: ContrachequeDaDemo, natureza: NaturezaLancamento, mudar: (lista: LancamentoDaDemo[]) => LancamentoDaDemo[]) {
    const antes = cc.lancamentos;
    cc.lancamentos = mudar(antes);
    const depois = contrachequeDto(clinicaId, cc);
    if (depois.valorLiquido < 0) {
      cc.lancamentos = antes;
      if (natureza === 'DESCONTO') {
        const semEste = contrachequeDto(clinicaId, cc);
        const disponivel = Math.max(0, semEste.valorLiquido);
        throw erro(409, 'DESCONTO_EXCEDE_PROVENTOS', `Este desconto deixaria o líquido negativo. Cabem no máximo R$ ${REAIS.format(disponivel)}.`);
      }
      const f = folha.folhas.find((x) => x.id === cc.folhaId)!;
      throw erro(409, 'LIQUIDO_NEGATIVO', `A mudança deixaria o contracheque de ${nomeDaCompetencia(f.competencia)} com líquido negativo. Ajuste os descontos dele antes.`);
    }
    return depois;
  }

  const lancamentoDe = (natureza: NaturezaLancamento, corpo: LancamentoRequest, id: string): LancamentoDaDemo => ({
    id,
    natureza,
    categoria: corpo.categoria,
    descricao: corpo.descricao?.trim() || null,
    tipo: corpo.tipo,
    valor: corpo.valor,
    quantidade: corpo.quantidade,
  });

  function rescisaoDto(clinicaId: string, vinculoId: string, pedido: RescisaoRequest, id: string | null): Rescisao {
    const p = pessoaDe(clinicaId, vinculoId);
    const c = contratoDe(vinculoId);
    if (!c) throw naoEncontrado('CONTRATO_NAO_ENCONTRADO', 'Esta pessoa não tem contrato de trabalho na clínica.');
    if (pedido.desligamentoEm < c.admissao) throw erro(400, 'DESLIGAMENTO_INVALIDO', 'O desligamento precisa ser entre a admissão e daqui a 90 dias.');
    /* RF28: o mês fechado já pagou o salário inteiro, e a rescisão pagaria os mesmos dias. */
    const fechados = fechadosDe(vinculoId);
    const mesFechado = fechados.map((x) => x.competencia).filter((m) => m >= pedido.desligamentoEm.slice(0, 7)).sort().at(-1);
    if (mesFechado) {
      throw erro(409, 'DESLIGAMENTO_EM_FOLHA_FECHADA',
        `A folha de ${nomeDaCompetencia(mesFechado)} já foi fechada com o salário desta pessoa. O desligamento precisa ser num mês depois do último fechado.`);
    }
    const multa = MOTIVOS[pedido.motivo].multa;
    const conta = calcularRescisao({
      salarioBase: c.salarioBase,
      admissao: c.admissao,
      ...pedido,
      saldoFgts: multa ? pedido.saldoFgts : null,
      fgtsDasFolhasFechadas: Object.fromEntries(fechados.map((x) => [x.competencia, contrachequeDto(clinicaId, x.cc).calculo.fgts.valor])),
    });
    return {
      id,
      vinculoId,
      nome: p.nome,
      avatar: p.avatar,
      cargo: c.cargo,
      salarioBase: c.salarioBase,
      admissao: c.admissao,
      ...pedido,
      avisoIndenizado: MOTIVOS[pedido.motivo].aviso && pedido.avisoIndenizado,
      ...conta,
    };
  }

  const natureza = (trecho: string): NaturezaLancamento => (trecho === 'descontos' ? 'DESCONTO' : 'PROVENTO');
  const C = String.raw`^\/api\/clinicas\/([\w-]+)`;
  const r = (padrao: string) => new RegExp(`${C}${padrao}$`);

  return [
    ['GET', r(String.raw`\/contratos`), (m) => {
      exigirFolha(m[1]);
      return equipe(m[1]).map((e) => funcionario(m[1], e.vinculoId));
    }],
    ['PUT', r(String.raw`\/contratos\/([\w-]+)`), (m, corpo) => {
      exigirFolha(m[1]);
      pessoaDe(m[1], m[2]);
      const dados = corpo as ContratoRequest;
      const atual = contratoDe(m[2]);
      if (atual?.demissao) throw erro(409, 'CONTRATO_ENCERRADO', 'Este contrato foi encerrado por rescisão. Para alterá-lo, desfaça a rescisão antes.');
      if (atual) Object.assign(atual, dados);
      else folha.contratos.push({ id: novoId('contrato'), vinculoId: m[2], demissao: null, ...dados });
      return funcionario(m[1], m[2]);
    }],
    ['DELETE', r(String.raw`\/contratos\/([\w-]+)`), (m) => {
      exigirFolha(m[1]);
      const c = contratoDe(m[2]);
      if (!c) throw naoEncontrado('CONTRATO_NAO_ENCONTRADO', 'Esta pessoa não tem contrato de trabalho na clínica.');
      if (c.demissao) throw erro(409, 'CONTRATO_ENCERRADO', 'Este contrato foi encerrado por rescisão. Para alterá-lo, desfaça a rescisão antes.');
      if (folha.contracheques.some((cc) => cc.vinculoId === m[2])) {
        throw erro(409, 'CONTRATO_EM_USO', 'Este contrato já tem contracheques e não pode ser excluído.');
      }
      folha.contratos = folha.contratos.filter((x) => x !== c);
      return undefined;
    }],
    ['GET', r(String.raw`\/folhas`), (m): FolhaResumo[] => {
      exigirFolha(m[1]);
      return folha.folhas
        .filter((f) => f.clinicaId === m[1])
        .sort((a, b) => b.competencia.localeCompare(a.competencia))
        .map(({ id, competencia, fechada }) => ({ id, competencia, fechada }));
    }],
    ['POST', r(String.raw`\/folhas`), (m, corpo) => {
      exigirFolha(m[1]);
      const competencia = (corpo as { competencia: string }).competencia;
      if (!/^\d{4}-\d{2}$/.test(competencia ?? '')) throw erro(400, 'COMPETENCIA_INVALIDA', 'Escolha uma competência entre janeiro de 2000 e o mês que vem.');
      const contratos = vigentes(m[1], competencia);
      if (contratos.length === 0) {
        throw erro(409, 'SEM_CONTRATOS', 'Nenhum contrato de trabalho vigora nesta competência. Cadastre os contratos antes de abrir a folha.');
      }
      let f = folha.folhas.find((x) => x.clinicaId === m[1] && x.competencia === competencia);
      if (f?.fechada) throw erro(409, 'FOLHA_FECHADA', 'Esta folha já foi fechada e não aceita mais alterações.');
      if (!f) {
        f = { id: novoId('folha'), clinicaId: m[1], competencia, fechada: false };
        folha.folhas.push(f);
      }
      const folhaId = f.id;
      for (const c of contratos) {
        if (!folha.contracheques.some((cc) => cc.folhaId === folhaId && cc.vinculoId === c.vinculoId)) {
          folha.contracheques.push({ id: novoId('contracheque'), folhaId, vinculoId: c.vinculoId, lancamentos: [] });
        }
      }
      return folhaDto(m[1], f);
    }],
    ['GET', r(String.raw`\/folhas\/([\w-]+)`), (m) => {
      exigirFolha(m[1]);
      return folhaDto(m[1], folhaDa(m[1], m[2]));
    }],
    ['POST', r(String.raw`\/folhas\/([\w-]+)\/fechamento`), (m) => {
      exigirFolha(m[1]);
      const f = folhaDa(m[1], m[2]);
      if (f.fechada) throw erro(409, 'FOLHA_FECHADA', 'Esta folha já foi fechada e não aceita mais alterações.');
      const daFolha = folha.contracheques.filter((c) => c.folhaId === f.id);
      if (daFolha.length === 0) {
        throw erro(409, 'FOLHA_VAZIA', 'Esta folha não tem contracheque nenhum. Abra a folha do mês de novo para incluir quem tem contrato.');
      }
      for (const cc of daFolha) {
        const contrato = contratoDe(cc.vinculoId)!;
        cc.salarioNoFechamento = contrato.salarioBase;
        cc.cargoNoFechamento = contrato.cargo;
      }
      f.fechada = true;
      return folhaDto(m[1], f);
    }],
    ['GET', r(String.raw`\/contracheques\/([\w-]+)\/pdf`), (m) => {
      exigirFolha(m[1]);
      contrachequeDa(m[1], m[2], false);
      return { arquivo: PDF_DE_EXEMPLO };
    }],
    ['POST', r(String.raw`\/contracheques\/([\w-]+)\/(descontos|proventos)`), (m, corpo) => {
      exigirFolha(m[1]);
      const cc = contrachequeDa(m[1], m[2]);
      const n = natureza(m[3]);
      validarLancamento(n, corpo as LancamentoRequest);
      return aplicar(m[1], cc, n, (lista) => [...lista, lancamentoDe(n, corpo as LancamentoRequest, novoId('lancamento'))]);
    }],
    ['PUT', r(String.raw`\/contracheques\/([\w-]+)\/(descontos|proventos)\/([\w-]+)`), (m, corpo) => {
      exigirFolha(m[1]);
      const cc = contrachequeDa(m[1], m[2]);
      const n = natureza(m[3]);
      if (!cc.lancamentos.some((l) => l.id === m[4] && l.natureza === n)) {
        throw naoEncontrado('LANCAMENTO_NAO_ENCONTRADO', 'Este lançamento não está mais no contracheque.');
      }
      validarLancamento(n, corpo as LancamentoRequest);
      return aplicar(m[1], cc, n, (lista) => lista.map((l) => (l.id === m[4] ? lancamentoDe(n, corpo as LancamentoRequest, l.id) : l)));
    }],
    ['DELETE', r(String.raw`\/contracheques\/([\w-]+)\/(descontos|proventos)\/([\w-]+)`), (m) => {
      exigirFolha(m[1]);
      const cc = contrachequeDa(m[1], m[2]);
      const n = natureza(m[3]);
      if (!cc.lancamentos.some((l) => l.id === m[4] && l.natureza === n)) {
        throw naoEncontrado('LANCAMENTO_NAO_ENCONTRADO', 'Este lançamento não está mais no contracheque.');
      }
      /* Tirar um desconto nunca deixa o líquido negativo; tirar um provento pode, e o
         servidor responde com o texto do líquido negativo, não com o do teto. */
      return aplicar(m[1], cc, 'PROVENTO', (lista) => lista.filter((l) => l.id !== m[4]));
    }],
    ['GET', r(String.raw`\/rescisoes`), (m) => {
      exigirFolha(m[1]);
      const daEquipe = new Set(equipe(m[1]).map((e) => e.vinculoId));
      return folha.rescisoes.filter((x) => daEquipe.has(x.vinculoId)).map((x) => rescisaoDto(m[1], x.vinculoId, x, `rescisao-${x.vinculoId}`));
    }],
    ['POST', r(String.raw`\/rescisoes\/([\w-]+)\/simulacao`), (m, corpo) => {
      exigirFolha(m[1]);
      return rescisaoDto(m[1], m[2], corpo as RescisaoRequest, null);
    }],
    ['PUT', r(String.raw`\/rescisoes\/([\w-]+)`), (m, corpo) => {
      exigirFolha(m[1]);
      const pedido = corpo as RescisaoRequest;
      const resposta = rescisaoDto(m[1], m[2], pedido, `rescisao-${m[2]}`);
      /* A rescisão substitui o contracheque do mês do desligamento: com lançamentos nele, é
         recusada; vazio, ele sai da folha (e os dos meses seguintes também). */
      const mes = pedido.desligamentoEm.slice(0, 7);
      const daqui = folha.contracheques.filter((cc) => {
        const f = folha.folhas.find((x) => x.id === cc.folhaId);
        return cc.vinculoId === m[2] && f && !f.fechada && f.competencia >= mes;
      });
      const comLancamentos = daqui.find((cc) => cc.lancamentos.length > 0);
      if (comLancamentos) {
        const f = folha.folhas.find((x) => x.id === comLancamentos.folhaId)!;
        throw erro(409, 'CONTRACHEQUE_COM_LANCAMENTOS',
          `O contracheque de ${nomeDaCompetencia(f.competencia)} desta pessoa tem lançamentos, e a rescisão substitui esse contracheque. Remova os lançamentos dele antes.`);
      }
      folha.contracheques = folha.contracheques.filter((cc) => !daqui.includes(cc));
      folha.rescisoes = [...folha.rescisoes.filter((x) => x.vinculoId !== m[2]), { vinculoId: m[2], ...pedido }];
      contratoDe(m[2])!.demissao = pedido.desligamentoEm;
      return resposta;
    }],
    ['DELETE', r(String.raw`\/rescisoes\/([\w-]+)`), (m) => {
      exigirFolha(m[1]);
      if (!folha.rescisoes.some((x) => x.vinculoId === m[2])) {
        throw naoEncontrado('RESCISAO_NAO_ENCONTRADA', 'Este contrato não tem rescisão registrada.');
      }
      folha.rescisoes = folha.rescisoes.filter((x) => x.vinculoId !== m[2]);
      const c = contratoDe(m[2]);
      if (c) c.demissao = null;
      return undefined;
    }],
  ];
}
