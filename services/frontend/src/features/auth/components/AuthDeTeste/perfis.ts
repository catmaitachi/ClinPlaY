import type { Perfil, Preferencias } from '../../types';

/**
 * Os perfis de teste do `?mock=<nome>` (ver `lib/perfilDeTeste.ts`). Um por papel
 * e um por estado da conta que tem tela própria. Dados inventados de propósito,
 * sem foto: nada aqui sai para a rede.
 */
const PREFERENCIAS: Preferencias = {
  tamanhoFonte: 'PADRAO',
  tema: 'SISTEMA',
  reduzirMovimento: false,
  altoContraste: false,
  reduzirTransparencia: false,
};

const base = {
  telefone: '(11) 98765-4321',
  nascimento: '1979-05-14',
  preferencias: PREFERENCIAS,
} satisfies Partial<Perfil>;

export const PERFIS_DE_TESTE: Record<string, Perfil> = {
  paciente: {
    ...base,
    id: 'teste-paciente',
    email: 'paciente@teste.local',
    nome: 'Marina Duarte',
    papel: 'PACIENTE',
    status: 'ATIVO',
  },
  fisioterapeuta: {
    ...base,
    id: 'teste-fisioterapeuta',
    email: 'fisio@teste.local',
    nome: 'Rafael Moreira',
    papel: 'FISIOTERAPEUTA',
    status: 'ATIVO',
    dadosProfissionais: {
      registro: '128734-F',
      especialidade: 'Ortopedia e traumatologia',
      conselho: { id: 'teste-crefito-3', nome: 'CREFITO', numero: '3', uf: 'SP' },
      verificado: false,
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
};
