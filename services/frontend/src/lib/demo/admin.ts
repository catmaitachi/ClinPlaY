import type { Papel, Perfil, StatusConta } from '../../features/auth/types';
import type {
  ClinicaAdmin,
  CobrancaDeAssinatura,
  ConselhoAdmin,
  ConselhoRequest,
  Cupom,
  CupomRequest,
  EstatisticasUsuarios,
  PaginaAdmin,
  PaginaDeClinicas,
  PedidoDeAdministrador,
  PerfilAdminRequest,
  PlanoAdmin,
  PlanoRequest,
  ReceitaAdmin,
  SituacaoAssinatura,
  UsuarioResumo,
} from '../../features/admin/types';
import { CPF_INVALIDO, cpfValido, formatarCpf } from '../../features/auth/utils/cpf.ts';
import { paraISO, type Dia } from './regras/dias.ts';

/**
 * A administração na demonstração (`?demo=admin`, só no `vite dev`): as rotas de
 * `/api/admin/**` respondidas com dados fictícios, para a tela do administrador ser vista
 * e conferida sem login. As contas saem das pessoas do mundo da demo (quem tem vínculo
 * de profissional é fisioterapeuta, o resto é paciente) e mais as contas de teste; os
 * conselhos e os cupons são de exemplo. Escrever vale até recarregar, como no resto da
 * demo. Nada aqui é número de produção.
 */

type Erro = (status: number, codigo: string, mensagem: string) => Error;

type Contexto = {
  hoje: Dia;
  pessoas: ReadonlyArray<{ id: string; nome: string; email: string; telefone: string; nascimento: string }>;
  /** Quem tem vínculo de profissional em alguma clínica. */
  profissionais: ReadonlySet<string>;
  /** Só o perfil admin chega aqui; os outros recebem 403, como no servidor. */
  ehAdmin: boolean;
  novoId: (prefixo: string) => string;
  erro: Erro;
  /** As clínicas do mundo com as contagens do momento (o mundo muda durante a sessão, por isso é função). */
  clinicas: () => ReadonlyArray<ClinicaDoMundo>;
};

/** O que a administração lê de cada clínica do mundo: o cadastro e as contagens, nunca dado de saúde. */
export type ClinicaDoMundo = {
  id: string;
  nome: string;
  tag: string;
  especialidade: string;
  cidade: string;
  uf: string;
  cnpj: string | null;
  publica: boolean;
  responsavelId: string | null;
  profissionais: number;
  pacientes: number;
  acompanhamentosAtivos: number;
  exercicios: number;
};

/* Os planos e as assinaturas da demonstração: preços e datas de EXEMPLO, para a tela de
   receita ter o que mostrar. Nada disso é preço do produto. */
const PLANOS: Record<string, number> = { Essencial: 89, Clínica: 189, Rede: 389 };

type AssinaturaDaDemo = {
  clinicaId: string;
  plano: keyof typeof PLANOS;
  /** Dias antes de hoje em que o primeiro ciclo começou. */
  inicio: number;
  situacao: SituacaoAssinatura;
  /** Cancelada: a última cobrança é a que já foi feita, e não vem outra. */
  ultimoCiclo?: number;
  /** Desconto do cupom na primeira cobrança, em fração (0,2 é 20%). */
  cupom?: number;
};

const ASSINATURAS: AssinaturaDaDemo[] = [
  { clinicaId: 'movimento', plano: 'Clínica', inicio: 420, situacao: 'ATIVA' },
  { clinicaId: 'respira', plano: 'Rede', inicio: 300, situacao: 'ATIVA' },
  // A renovação de três dias atrás falhou: em atraso, dentro da carência de 7 dias.
  { clinicaId: 'equilibrio', plano: 'Essencial', inicio: 213, situacao: 'EM_ATRASO' },
  { clinicaId: 'vitalis', plano: 'Essencial', inicio: 150, situacao: 'ATIVA', cupom: 0.1 },
  { clinicaId: 'aquarela', plano: 'Clínica', inicio: 250, situacao: 'CANCELADA', ultimoCiclo: 10 },
  { clinicaId: 'reabilita', plano: 'Essencial', inicio: 2, situacao: 'AGUARDANDO_PAGAMENTO' },
  { clinicaId: 'serena', plano: 'Clínica', inicio: 40, situacao: 'ATIVA', cupom: 0.2 },
];

const CICLO = 30;

type Rota = [string, RegExp, (m: RegExpMatchArray, corpo: unknown, caminho: string) => unknown];

type Conta = UsuarioResumo & { telefone: string; nascimento: string; conselhoId?: string; registro?: string; especialidade?: string; cpf?: string };

const POR_PAGINA = 10;
const semAcento = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
const PREFERENCIAS: Perfil['preferencias'] = { tamanhoFonte: 'PADRAO', tema: 'SISTEMA', reduzirMovimento: false, altoContraste: false, reduzirTransparencia: false };

export function rotasDoAdmin({ hoje, pessoas, profissionais, ehAdmin, novoId, erro, clinicas }: Contexto): Rota[] {
  const dia = (deslocamento: number) => paraISO(hoje + deslocamento);

  let conselhos: Array<Omit<ConselhoAdmin, 'fisioterapeutas'>> = [
    { id: 'demo-crefito-3', nome: 'CREFITO', numero: '3', uf: 'SP' },
    { id: 'demo-crefito-2', nome: 'CREFITO', numero: '2', uf: 'RJ' },
    { id: 'demo-crefito-4', nome: 'CREFITO', numero: '4', uf: 'MG' },
    { id: 'demo-crefito-8', nome: 'CREFITO', numero: '8', uf: 'PR' },
  ];

  /* As contas: cada pessoa do mundo, com um cadastro espalhado pelo último ano, e duas
     situações fora do comum para os filtros terem o que mostrar. */
  let contas: Conta[] = [
    ...pessoas.map((p, i): Conta => {
      const fisio = profissionais.has(p.id);
      return {
        id: p.id,
        nome: p.nome,
        email: p.email,
        telefone: p.telefone,
        nascimento: p.nascimento,
        papel: fisio ? 'FISIOTERAPEUTA' : 'PACIENTE',
        status: p.id === 'pedro' ? 'INATIVO' : p.id === 'otavio' ? 'BLOQUEADO' : 'ATIVO',
        desabilitadoEm: p.id === 'pedro' ? dia(-9) : undefined,
        criadoEm: dia(-((i * 17) % 330) - 3),
        ...(fisio ? { conselhoId: 'demo-crefito-3', registro: `${120000 + i * 731}-F`, especialidade: 'Ortopedia e traumatologia' } : {}),
      };
    }),
    { id: 'teste-admin', nome: 'Helena Castro', email: 'admin@teste.local', telefone: '(11) 98765-4321', nascimento: '1979-05-14', papel: 'ADMINISTRADOR', status: 'ATIVO', criadoEm: dia(-340) },
    { id: 'teste-em-analise', nome: 'Otávio Lins', email: 'pendente@teste.local', telefone: '(11) 98765-4321', nascimento: '1979-05-14', papel: 'ADMINISTRADOR', status: 'BLOQUEADO', criadoEm: dia(-2) },
    { id: 'demo-admin-recusado', nome: 'Renata Prado', email: 'renata.prado@teste.local', telefone: '(11) 98765-4321', nascimento: '1985-08-02', papel: 'ADMINISTRADOR', status: 'BLOQUEADO', criadoEm: dia(-21) },
  ];

  /* O pedido de cada administrador (ADM-02): quem não está aqui foi aprovado. */
  const aprovacoes = new Map<string, 'PENDENTE' | 'RECUSADO'>([['teste-em-analise', 'PENDENTE'], ['demo-admin-recusado', 'RECUSADO']]);
  const pedidoDe = (id: string) => {
    const c = conta(id);
    if (c.papel !== 'ADMINISTRADOR') throw erro(409, 'NAO_E_PEDIDO_DE_ADMINISTRADOR', 'Esta conta não é um pedido de administrador.');
    if (!aprovacoes.has(id)) throw erro(403, 'ADMINISTRADOR_SOMENTE_LEITURA', 'Contas de administrador podem ser apenas consultadas.');
    return c;
  };

  /* O catálogo de planos (ASS-01): o Gratuito, onde toda clínica começa, e dois pagos. */
  let planos: PlanoAdmin[] = [
    { id: 'demo-plano-gratuito', nome: 'Gratuito', descricao: 'O plano em que toda clínica começa.', precoMensal: 0,
      limites: { PROFISSIONAIS: 3, PACIENTES: 30, ACOMPANHAMENTOS: 30, EXERCICIOS: 40 }, noCatalogo: true, padrao: true, estatisticasConsolidadas: false, emUso: true },
    { id: 'demo-plano-equipe', nome: 'Equipe', descricao: 'Para a clínica que está crescendo.', precoMensal: 89.9,
      limites: { PROFISSIONAIS: 8, PACIENTES: 150, ACOMPANHAMENTOS: 150, EXERCICIOS: 200 }, noCatalogo: true, padrao: false, estatisticasConsolidadas: false, emUso: true },
    { id: 'demo-plano-clinica', nome: 'Clínica', descricao: 'Sem aperto para equipes grandes.', precoMensal: 189.9,
      limites: { PROFISSIONAIS: 25, PACIENTES: 600, ACOMPANHAMENTOS: 600, EXERCICIOS: 800 }, noCatalogo: true, padrao: false, estatisticasConsolidadas: true, emUso: false },
  ];
  const cupomDe = (dados: CupomRequest, id: string): Cupom => {
    const { planoIds, ...resto } = dados;
    return { ...resto, id, situacao: situacaoDoCupom(dados), planos: planos.filter((p) => planoIds.includes(p.id)).map((p) => ({ id: p.id, nome: p.nome })) };
  };

  let cupons: Cupom[] = [
    { id: 'demo-cupom-1', codigo: 'BEMVINDA20', descricao: 'Primeiro mês com 20% para clínicas novas.', tipo: 'PERCENTUAL', desconto: 20, inicio: dia(-60), fim: dia(30), limiteTotal: 100, limitePorClinica: 1, ativo: true, planos: [], duracaoMeses: 1, situacao: 'ATIVO' },
    { id: 'demo-cupom-2', codigo: 'CONGRESSO50', descricao: 'Desconto do estande no congresso.', tipo: 'VALOR_FIXO', desconto: 50, inicio: dia(12), fim: dia(45), limiteTotal: 40, limitePorClinica: 1, ativo: true, planos: [{ id: 'demo-plano-clinica', nome: 'Clínica' }], duracaoMeses: 3, situacao: 'AGENDADO' },
    { id: 'demo-cupom-3', codigo: 'INVERNO15', descricao: 'Campanha de julho.', tipo: 'PERCENTUAL', desconto: 15, inicio: dia(-120), fim: dia(-30), limiteTotal: null, limitePorClinica: null, ativo: true, planos: [], duracaoMeses: 1, situacao: 'EXPIRADO' },
    { id: 'demo-cupom-4', codigo: 'PARCEIRO10', descricao: 'Clínicas indicadas por parceiros.', tipo: 'PERCENTUAL', desconto: 10, inicio: null, fim: null, limiteTotal: null, limitePorClinica: 2, ativo: false, planos: [], duracaoMeses: 1, situacao: 'DESATIVADO' },
  ];

  const exigir = () => {
    if (!ehAdmin) throw erro(403, 'SEM_PERMISSAO', 'A administração é do administrador.');
  };
  const consulta = (caminho: string) => new URLSearchParams(caminho.split('?')[1] ?? '');
  const pagina = <T,>(itens: T[], p: number, extra: Partial<PaginaAdmin<T>> = {}): PaginaAdmin<T> => ({
    itens: itens.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA),
    total: itens.length,
    pagina: p,
    porPagina: POR_PAGINA,
    ...extra,
  });
  const situacaoDe = (c: Conta) => (c.status === 'BLOQUEADO' ? 'BLOQUEADO' : c.desabilitadoEm ? 'DESABILITADO' : c.status);
  const conta = (id: string) => {
    const c = contas.find((x) => x.id === id);
    if (!c) throw erro(404, 'NAO_ENCONTRADO', 'Não encontramos esta conta.');
    return c;
  };
  const perfilDe = (c: Conta): Perfil => {
    const conselho = conselhos.find((x) => x.id === c.conselhoId);
    return {
      id: c.id,
      email: c.email,
      nome: c.nome,
      telefone: c.telefone,
      nascimento: c.nascimento,
      papel: c.papel,
      status: c.status,
      desabilitadoEm: c.desabilitadoEm,
      preferencias: PREFERENCIAS,
      ...(c.papel === 'FISIOTERAPEUTA' && conselho && c.registro
        ? { dadosProfissionais: { registro: c.registro, especialidade: c.especialidade ?? '', conselho, cpf: c.cpf ? formatarCpf(c.cpf) : null } }
        : {}),
    };
  };
  const intocavel = (c: Conta) => {
    if (c.papel === 'ADMINISTRADOR') throw erro(409, 'ADMIN_PROTEGIDO', 'Administradores não são alterados por este painel.');
  };
  const resumo = ({ telefone: _t, nascimento: _n, conselhoId: _c, registro: _r, especialidade: _e, cpf: _cpf, ...r }: Conta): UsuarioResumo => r;

  /* RNF13, como o `PerfilService.cpfConferido` do servidor: os dígitos conferem e o número
     não é de outra conta. As contas do mundo nascem sem CPF, como as de antes do pedido. */
  function cpfDoPedido(perfil: PerfilAdminRequest, dono: string | null) {
    if (perfil.tipo !== 'FISIOTERAPEUTA') return undefined;
    const cpf = (perfil.cpf ?? '').replace(/\D/g, '');
    if (!cpfValido(cpf)) throw erro(400, 'CPF_INVALIDO', CPF_INVALIDO);
    if (contas.some((c) => c.cpf === cpf && c.id !== dono)) throw erro(409, 'CPF_EM_USO', 'Este CPF já está cadastrado em outra conta.');
    return cpf;
  }

  function listarUsuarios(caminho: string) {
    const q = consulta(caminho);
    const busca = (q.get('busca') ?? '').trim().toLocaleLowerCase('pt-BR');
    const papel = q.get('papel') ?? '';
    const situacao = q.get('situacao') ?? '';
    const achadas = contas
      .filter((c) => !busca || c.nome.toLocaleLowerCase('pt-BR').includes(busca) || c.email.toLocaleLowerCase('pt-BR').includes(busca))
      .filter((c) => !papel || c.papel === papel)
      .filter((c) => !situacao || situacaoDe(c) === situacao)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return pagina(achadas.map(resumo), Number(q.get('pagina') ?? 0), { credenciaisConfiguradas: true });
  }

  function salvarUsuario(id: string | null, corpo: unknown) {
    const { email, perfil } = (id ? { email: '', perfil: corpo } : corpo) as { email: string; perfil: PerfilAdminRequest };
    if (id) {
      const c = conta(id);
      intocavel(c);
      const cpf = cpfDoPedido(perfil, c.id);
      Object.assign(c, { nome: perfil.nome, telefone: perfil.telefone, nascimento: perfil.nascimento, papel: perfil.tipo, conselhoId: perfil.conselhoId, registro: perfil.registro, especialidade: perfil.especialidade, cpf });
      return perfilDe(c);
    }
    if (contas.some((c) => c.email === email)) throw erro(409, 'EMAIL_EM_USO', 'Já existe uma conta com este e-mail.');
    const cpf = cpfDoPedido(perfil, null);
    const nova: Conta = {
      id: novoId('conta'),
      email,
      nome: perfil.nome,
      telefone: perfil.telefone,
      nascimento: perfil.nascimento,
      papel: perfil.tipo,
      status: 'ATIVO',
      criadoEm: dia(0),
      conselhoId: perfil.conselhoId,
      registro: perfil.registro,
      especialidade: perfil.especialidade,
      cpf,
    };
    contas = [...contas, nova];
    return perfilDe(nova);
  }

  function estatisticas(caminho: string): EstatisticasUsuarios {
    const q = consulta(caminho);
    const fim = q.get('fim') || dia(0);
    const inicioPadrao = (() => {
      const [a, m] = fim.split('-').map(Number);
      const d = new Date(a, m - 12, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    })();
    const inicio = q.get('inicio') || inicioPadrao;
    const meses: string[] = [];
    for (let [a, m] = inicio.split('-').map(Number); `${a}-${String(m).padStart(2, '0')}` <= fim.slice(0, 7); m === 12 ? ((a += 1), (m = 1)) : (m += 1)) {
      meses.push(`${a}-${String(m).padStart(2, '0')}`);
    }
    const papeis: Papel[] = ['PACIENTE', 'FISIOTERAPEUTA', 'ADMINISTRADOR'];
    return {
      totais: {
        total: contas.length,
        ativos: contas.filter((c) => situacaoDe(c) === 'ATIVO').length,
        bloqueados: contas.filter((c) => situacaoDe(c) === 'BLOQUEADO').length,
        inativos: contas.filter((c) => situacaoDe(c) === 'INATIVO').length,
        desabilitados: contas.filter((c) => situacaoDe(c) === 'DESABILITADO').length,
      },
      porPapel: papeis.map((papel) => ({ papel, total: contas.filter((c) => c.papel === papel).length })),
      cadastros: meses.map((mes) => ({ mes, total: contas.filter((c) => c.criadoEm?.startsWith(mes)).length })),
      inicio,
      fim,
      clinicas: (() => {
        const todas = clinicas();
        const ativas = todas.filter((c) => !desativadas.has(c.id));
        return {
          total: todas.length,
          ativas: ativas.length,
          desativadas: todas.length - ativas.length,
          profissionais: ativas.reduce((s, c) => s + c.profissionais, 0),
          pacientes: ativas.reduce((s, c) => s + c.pacientes, 0),
        };
      })(),
      // Desativada, a clínica tem os acompanhamentos suspensos (ADM-Q3): não contam como ativos.
      acompanhamentosAtivos: clinicas()
        .filter((c) => !desativadas.has(c.id))
        .reduce((s, c) => s + c.acompanhamentosAtivos, 0),
      // As assinaturas pela situação de cada clínica da demo (a que tem plano).
      assinaturas: (() => {
        const porSituacao: Record<SituacaoAssinatura, number> = { AGUARDANDO_PAGAMENTO: 0, ATIVA: 0, EM_ATRASO: 0, CANCELADA: 0, VENCIDA: 0 };
        const porPlano = new Map<string, number>();
        for (const c of clinicas()) {
          const a = assinaturaDe(c.id);
          if (!a) continue;
          if (a.precoMensal > 0) porSituacao[a.situacao] += 1;
          porPlano.set(a.plano, (porPlano.get(a.plano) ?? 0) + 1);
        }
        return { porSituacao, porPlano: [...porPlano].map(([plano, total]) => ({ plano, total })).sort((x, y) => y.total - x.total) };
      })(),
    };
  }

  /* ---- Clínicas (ADM-08, ADM-Q3) ---- */

  /** Desativadas pelo administrador nesta sessão, com o dia. Vale até recarregar, como o resto da demo. */
  const desativadas = new Map<string, string>();

  const assinaturaDe = (clinicaId: string): ClinicaAdmin['assinatura'] => {
    const a = ASSINATURAS.find((x) => x.clinicaId === clinicaId);
    // Sem plano pago, a clínica está no Gratuito, como no servidor (toda clínica tem plano vigente).
    return a ? { plano: a.plano, situacao: a.situacao, precoMensal: PLANOS[a.plano] } : { plano: 'Gratuito', situacao: 'ATIVA', precoMensal: 0 };
  };

  function clinicaAdmin(c: ClinicaDoMundo, i: number): ClinicaAdmin {
    const responsavel = contas.find((x) => x.id === c.responsavelId);
    return {
      id: c.id,
      nome: c.nome,
      tag: c.tag,
      especialidade: c.especialidade,
      cidade: c.cidade,
      uf: c.uf,
      cnpj: c.cnpj,
      publica: c.publica && !desativadas.has(c.id),
      criadaEm: dia(-(ASSINATURAS.find((a) => a.clinicaId === c.id)?.inicio ?? 30) - 4 - i),
      desativadaEm: desativadas.get(c.id) ?? null,
      responsavel: responsavel ? { nome: responsavel.nome, email: responsavel.email } : null,
      contagens: {
        profissionais: c.profissionais,
        pacientes: c.pacientes,
        acompanhamentosAtivos: desativadas.has(c.id) ? 0 : c.acompanhamentosAtivos,
        exercicios: c.exercicios,
      },
      assinatura: assinaturaDe(c.id),
    };
  }

  function listarClinicas(caminho: string): PaginaDeClinicas {
    const q = consulta(caminho);
    const busca = semAcento((q.get('busca') ?? '').trim());
    const situacao = q.get('situacao') ?? '';
    const achadas = clinicas()
      .map(clinicaAdmin)
      .filter((c) => !busca || [c.nome, c.tag, c.cidade, c.cnpj ?? '', c.responsavel?.nome ?? ''].some((v) => semAcento(v).includes(busca)))
      .filter((c) => !situacao || (situacao === 'DESATIVADA' ? c.desativadaEm : !c.desativadaEm))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return { ...pagina(achadas, Number(q.get('pagina') ?? 0)), gestaoDisponivel: true };
  }

  function clinicaPorId(id: string) {
    const i = clinicas().findIndex((c) => c.id === id);
    if (i < 0) throw erro(404, 'NAO_ENCONTRADO', 'Não encontramos esta clínica.');
    return clinicaAdmin(clinicas()[i], i);
  }

  /* ---- Receita das assinaturas ---- */

  /** As cobranças de todas as assinaturas, uma por ciclo de 30 dias desde o começo. */
  function cobrancas(): CobrancaDeAssinatura[] {
    const nomes = new Map(clinicas().map((c) => [c.id, c.nome]));
    return ASSINATURAS.flatMap((a) => {
      const lista: CobrancaDeAssinatura[] = [];
      const fim = a.ultimoCiclo ?? 0;
      for (let atras = a.inicio, n = 0; atras >= fim; atras -= CICLO, n += 1) {
        const cheio = PLANOS[a.plano];
        const desconto = n === 0 && a.cupom ? Math.round(cheio * a.cupom * 100) / 100 : 0;
        const ultima = atras - CICLO < fim;
        const situacao = ultima && a.situacao === 'EM_ATRASO' ? 'FALHOU' : ultima && a.situacao === 'AGUARDANDO_PAGAMENTO' ? 'PENDENTE' : 'PAGA';
        lista.push({
          id: `cob-${a.clinicaId}-${n}`,
          clinica: { id: a.clinicaId, nome: nomes.get(a.clinicaId) ?? a.clinicaId },
          plano: a.plano,
          valor: cheio - desconto,
          desconto,
          situacao,
          quando: dia(-atras),
        });
      }
      return lista;
    });
  }

  function receita(caminho: string): ReceitaAdmin {
    const atual = dia(0).slice(0, 7);
    const competencia = consulta(caminho).get('competencia') || atual;
    if (!/^\d{4}-\d{2}$/.test(competencia) || competencia > atual) throw erro(400, 'DADOS_INVALIDOS', 'Escolha um mês até o atual.');
    const [ano, mes] = competencia.split('-').map(Number);
    const meses = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(ano, mes - 12 + i, 1)).toISOString().slice(0, 7));
    const todas = cobrancas();
    const pagas = todas.filter((c) => c.situacao === 'PAGA');
    const doMes = (m: string) => pagas.filter((c) => c.quando.startsWith(m));
    const emDia = ASSINATURAS.filter((a) => a.situacao === 'ATIVA' || a.situacao === 'EM_ATRASO');
    const conta = (s: SituacaoAssinatura) => ASSINATURAS.filter((a) => a.situacao === s).length;
    const soma = (lista: CobrancaDeAssinatura[], campo: 'valor' | 'desconto') => Math.round(lista.reduce((t, c) => t + c[campo], 0) * 100) / 100;
    return {
      disponivel: true,
      modoTeste: true,
      competencia,
      recebidoNoMes: soma(doMes(competencia), 'valor'),
      descontosNoMes: soma(doMes(competencia), 'desconto'),
      cobrancasPagasNoMes: doMes(competencia).length,
      recorrenteMensal: emDia.reduce((t, a) => t + PLANOS[a.plano], 0),
      assinaturas: { ativas: conta('ATIVA'), emAtraso: conta('EM_ATRASO'), aguardando: conta('AGUARDANDO_PAGAMENTO'), canceladas: conta('CANCELADA'), vencidas: conta('VENCIDA') },
      porMes: meses.map((m) => ({ mes: m, total: soma(doMes(m), 'valor') })),
      porPlano: Object.keys(PLANOS).map((plano) => {
        const doPlano = emDia.filter((a) => a.plano === plano);
        return { plano, assinaturas: doPlano.length, recorrente: doPlano.length * PLANOS[plano] };
      }),
      cobrancas: todas.filter((c) => c.quando.startsWith(competencia)).sort((x, y) => y.quando.localeCompare(x.quando)),
    };
  }

  function situacaoDoCupom(c: CupomRequest): Cupom['situacao'] {
    const hojeIso = dia(0);
    if (!c.ativo) return 'DESATIVADO';
    if (c.fim && c.fim < hojeIso) return 'EXPIRADO';
    if (c.inicio && c.inicio > hojeIso) return 'AGENDADO';
    return 'ATIVO';
  }

  const comAdmin = (executar: Rota[2]): Rota[2] => (m, corpo, caminho) => {
    exigir();
    return executar(m, corpo, caminho);
  };

  const rotas: Rota[] = [
    ['GET', /^\/api\/admin\/conselhos$/, () =>
      conselhos.map((c) => ({ ...c, fisioterapeutas: contas.filter((x) => x.papel === 'FISIOTERAPEUTA' && x.conselhoId === c.id).length }))],
    ['POST', /^\/api\/admin\/conselhos$/, (_, corpo) => {
      const novo = { id: novoId('conselho'), ...(corpo as ConselhoRequest) };
      conselhos = [...conselhos, novo];
      return { ...novo, fisioterapeutas: 0 };
    }],
    ['PUT', /^\/api\/admin\/conselhos\/([\w-]+)$/, (m, corpo) => {
      conselhos = conselhos.map((c) => (c.id === m[1] ? { ...c, ...(corpo as ConselhoRequest) } : c));
      return { ...conselhos.find((c) => c.id === m[1]), fisioterapeutas: 0 };
    }],
    ['DELETE', /^\/api\/admin\/conselhos\/([\w-]+)$/, (m) => {
      if (contas.some((c) => c.conselhoId === m[1] && c.papel === 'FISIOTERAPEUTA')) {
        throw erro(409, 'CONSELHO_EM_USO', 'Há fisioterapeutas neste conselho.');
      }
      conselhos = conselhos.filter((c) => c.id !== m[1]);
      return undefined;
    }],
    ['GET', /^\/api\/admin\/usuarios$/, (_, __, caminho) => listarUsuarios(caminho)],
    ['GET', /^\/api\/admin\/usuarios\/([\w-]+)$/, (m) => perfilDe(conta(m[1]))],
    ['POST', /^\/api\/admin\/usuarios$/, (_, corpo) => salvarUsuario(null, corpo)],
    ['PUT', /^\/api\/admin\/usuarios\/([\w-]+)$/, (m, corpo) => salvarUsuario(m[1], corpo)],
    ['PATCH', /^\/api\/admin\/usuarios\/([\w-]+)\/status$/, (m, corpo) => {
      const c = conta(m[1]);
      intocavel(c);
      c.status = (corpo as { status: StatusConta }).status;
      if (c.status === 'ATIVO') c.desabilitadoEm = undefined;
      return perfilDe(c);
    }],
    ['DELETE', /^\/api\/admin\/usuarios\/([\w-]+)$/, (m) => {
      intocavel(conta(m[1]));
      contas = contas.filter((c) => c.id !== m[1]);
      return undefined;
    }],
    ['POST', /^\/api\/admin\/usuarios\/([\w-]+)\/recuperacao-senha$/, (m) => {
      intocavel(conta(m[1]));
      return undefined;
    }],
    ['GET', /^\/api\/admin\/cupons$/, (_, __, caminho) => {
      const q = consulta(caminho);
      const busca = (q.get('busca') ?? '').trim().toLocaleLowerCase('pt-BR');
      const achados = cupons.filter((c) => !busca || c.codigo.toLocaleLowerCase('pt-BR').includes(busca) || c.descricao.toLocaleLowerCase('pt-BR').includes(busca));
      return pagina(achados, Number(q.get('pagina') ?? 0));
    }],
    ['POST', /^\/api\/admin\/cupons$/, (_, corpo) => {
      const dados = corpo as CupomRequest;
      if (cupons.some((c) => c.codigo === dados.codigo)) throw erro(409, 'CUPOM_DUPLICADO', 'Já existe um cupom com este código.');
      const novo = cupomDe(dados, novoId('cupom'));
      cupons = [novo, ...cupons];
      return novo;
    }],
    ['PUT', /^\/api\/admin\/cupons\/([\w-]+)$/, (m, corpo) => {
      const dados = corpo as CupomRequest;
      cupons = cupons.map((c) => (c.id === m[1] ? cupomDe(dados, c.id) : c));
      return cupons.find((c) => c.id === m[1]);
    }],
    ['DELETE', /^\/api\/admin\/cupons\/([\w-]+)$/, (m) => {
      cupons = cupons.filter((c) => c.id !== m[1]);
      return undefined;
    }],
    ['GET', /^\/api\/admin\/estatisticas$/, (_, __, caminho) => estatisticas(caminho)],
    ['GET', /^\/api\/admin\/clinicas$/, (_, __, caminho) => listarClinicas(caminho)],
    ['GET', /^\/api\/admin\/clinicas\/([\w-]+)$/, (m) => clinicaPorId(m[1])],
    ['POST', /^\/api\/admin\/clinicas\/([\w-]+)\/desativar$/, (m) => {
      clinicaPorId(m[1]);
      if (!desativadas.has(m[1])) desativadas.set(m[1], dia(0));
      return clinicaPorId(m[1]);
    }],
    ['POST', /^\/api\/admin\/clinicas\/([\w-]+)\/reativar$/, (m) => {
      clinicaPorId(m[1]);
      desativadas.delete(m[1]);
      return clinicaPorId(m[1]);
    }],
    ['GET', /^\/api\/admin\/receita$/, (_, __, caminho) => receita(caminho)],
    ['GET', /^\/api\/admin\/planos$/, () => planos],
    ['POST', /^\/api\/admin\/planos$/, (_, corpo) => {
      const dados = corpo as PlanoRequest;
      if (dados.padrao) planos = planos.map((p) => ({ ...p, padrao: false }));
      const novo: PlanoAdmin = { ...dados, id: novoId('plano'), emUso: false };
      planos = [...planos, novo];
      return novo;
    }],
    ['PUT', /^\/api\/admin\/planos\/([\w-]+)$/, (m, corpo) => {
      const dados = corpo as PlanoRequest;
      if (dados.padrao) planos = planos.map((p) => ({ ...p, padrao: false }));
      planos = planos.map((p) => (p.id === m[1] ? { ...p, ...dados } : p));
      return planos.find((p) => p.id === m[1]);
    }],
    ['DELETE', /^\/api\/admin\/planos\/([\w-]+)$/, (m) => {
      const plano = planos.find((p) => p.id === m[1]);
      if (plano?.padrao) throw erro(409, 'PLANO_PADRAO_NAO_SAI_DO_CATALOGO', 'O plano padrão não sai do catálogo.');
      if (plano?.emUso) {
        planos = planos.map((p) => (p.id === m[1] ? { ...p, noCatalogo: false } : p));
        return { retiradoDoCatalogo: true };
      }
      planos = planos.filter((p) => p.id !== m[1]);
      return undefined;
    }],
    ['GET', /^\/api\/admin\/administradores\/pedidos$/, (): PedidoDeAdministrador[] =>
      contas
        .filter((c) => aprovacoes.has(c.id) && !c.desabilitadoEm)
        .sort((a, b) => (a.criadoEm ?? '').localeCompare(b.criadoEm ?? ''))
        .map((c) => ({ id: c.id, nome: c.nome, email: c.email, pedidoEm: c.criadoEm, aprovacao: aprovacoes.get(c.id)! }))],
    ['POST', /^\/api\/admin\/administradores\/([\w-]+)\/aprovar$/, (m) => {
      pedidoDe(m[1]).status = 'ATIVO';
      aprovacoes.delete(m[1]);
      return undefined;
    }],
    ['POST', /^\/api\/admin\/administradores\/([\w-]+)\/recusar$/, (m) => {
      pedidoDe(m[1]).status = 'BLOQUEADO';
      aprovacoes.set(m[1], 'RECUSADO');
      return undefined;
    }],
  ];
  return rotas.map(([verbo, padrao, executar]) => [verbo, padrao, comAdmin(executar)]);
}
