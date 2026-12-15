import type { Perfil, Preferencias } from '../../types';

/**
 * Os perfis da demonstração (`?demo=<nome>`, ver `lib/demo/sessao.ts`).
 * `paciente` e `profissional` são as pessoas do mundo da demo (Marina e Rafael,
 * em `lib/demo/mundo.ts`) e são públicos. Os demais existem só no `vite dev`,
 * um por estado da conta que tem tela própria. Tudo inventado, sem foto.
 */
const PREFERENCIAS: Preferencias = {
  tamanhoFonte: 'PADRAO',
  tema: 'SISTEMA',
  reduzirMovimento: false,
  altoContraste: false,
  reduzirTransparencia: false,
};

const base = {
  // O e-mail confirmado no cadastro; o telefone começa sem confirmar, para a demo mostrar o "Confirmar" (NOT-L1).
  emailConfirmado: true,
  telefoneConfirmado: false,
  telefone: '(11) 98765-4321',
  nascimento: '1979-05-14',
  preferencias: PREFERENCIAS,
} satisfies Partial<Perfil>;

export const PERFIS_DA_DEMO: Record<string, Perfil> = {
  paciente: {
    ...base,
    id: 'marina',
    email: 'marina.duarte@exemplo.com',
    nome: 'Marina Duarte',
    telefone: '(11) 98123-4567',
    nascimento: '1979-03-14',
    papel: 'PACIENTE',
    status: 'ATIVO',
  },
  profissional: {
    ...base,
    id: 'rafael',
    email: 'rafael.moreira@exemplo.com',
    nome: 'Rafael Moreira',
    telefone: '(11) 97654-3210',
    nascimento: '1984-08-02',
    papel: 'FISIOTERAPEUTA',
    status: 'ATIVO',
    modoSeguro: false,
    dadosProfissionais: {
      registro: '128734-F',
      especialidade: 'Ortopedia e traumatologia',
      conselho: { id: 'demo-crefito-3', nome: 'CREFITO', numero: '3', uf: 'SP' },
      /* RNF13. O exemplo clássico de documentação, válido pela conta do módulo 11: um
         número inventado com dígitos certos poderia ser o de alguém. */
      cpf: '123.456.789-09',
    },
  },
  admin: {
    ...base,
    id: 'teste-admin',
    email: 'admin@teste.local',
    nome: 'Helena Castro',
    papel: 'ADMINISTRADOR',
    status: 'ATIVO',
  },
  /* Administrador recém-cadastrado: nasce bloqueado, à espera de liberação. */
  'em-analise': {
    ...base,
    id: 'teste-em-analise',
    email: 'pendente@teste.local',
    nome: 'Otávio Lins',
    papel: 'ADMINISTRADOR',
    status: 'BLOQUEADO',
  },
  /* O próprio dono desabilitou: `INATIVO` com `desabilitadoEm`. */
  desabilitada: {
    ...base,
    id: 'teste-desabilitada',
    email: 'desabilitada@teste.local',
    nome: 'Beatriz Nogueira',
    papel: 'PACIENTE',
    status: 'INATIVO',
    desabilitadoEm: '2026-10-02',
    exclusaoPrevistaEm: '2028-10-02',
  },
  /* Conta que ainda deve o aceite do termo (#78): cai em `/aceitar-termos`. É a Marina,
     e não uma pessoa inventada, para o painel abrir com dados depois do aceite. A API de
     demonstração começa com a mesma pendência (`OPCOES_DO_PERFIL`, em `lib/demo/cliente.ts`). */
  'aceite-pendente': {
    ...base,
    id: 'marina',
    email: 'marina.duarte@exemplo.com',
    nome: 'Marina Duarte',
    telefone: '(11) 98123-4567',
    nascimento: '1979-03-14',
    papel: 'PACIENTE',
    status: 'ATIVO',
    aceitesPendentes: ['CONSENTIMENTO_SAUDE'],
  },
};
