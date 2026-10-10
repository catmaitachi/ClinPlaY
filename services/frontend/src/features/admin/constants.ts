/**
 * As quatro áreas da administração.
 *
 * Elas ficam num arquivo de dados, e não espalhadas no JSX, pela mesma regra do
 * conteúdo da landing: revisar um texto ou acrescentar uma área não deve exigir
 * abrir componente.
 *
 * As três que ainda não existem aparecem **visíveis e inertes**, e isso é decisão,
 * não descuido. É a mesma escolha já tomada na zona de risco do perfil: quem chega
 * procurando por "cupons" precisa saber que o lugar dele é aqui e que ainda não
 * chegou. Esconder faria a pessoa procurar no resto do sistema; um card que abre
 * uma tela vazia seria pior que um card apagado.
 */
export type AreaAdmin = {
  id: string;
  titulo: string;
  descricao: string;
  /** Âncora da seção correspondente. Ausente enquanto a área não existe. */
  href?: string;
};

/* Tipado como `readonly AreaAdmin[]`, e não `as const satisfies`: com o `as
   const` o TypeScript infere cada item com o SEU formato exato, e `href` deixa de
   existir nos três que não o têm — o componente perde o campo opcional que é
   justamente o que distingue a área pronta das que ainda não existem. */
export const AREAS_ADMIN: readonly AreaAdmin[] = [
  {
    id: 'conselhos',
    titulo: 'Conselhos',
    descricao: 'Os conselhos regionais que os fisioterapeutas escolhem no cadastro.',
    href: '#conselhos',
  },
  {
    id: 'cupons',
    titulo: 'Cupons',
    descricao: 'Descontos, validade e limites para planos de clínicas.',
    href: '/admin/cupons',
  },
  {
    id: 'usuarios',
    titulo: 'Usuários',
    descricao: 'Contas de pacientes, fisioterapeutas e administradores.',
    href: '/admin/usuarios',
  },
  {
    id: 'clinicas',
    titulo: 'Clínicas',
    descricao: 'As clínicas cadastradas e os profissionais vinculados a cada uma.',
  },
  {
    id: 'estatisticas',
    titulo: 'Estatísticas',
    descricao: 'Contas por papel, situação e período de cadastro.',
    href: '/admin/estatisticas',
  },
];

export const NAVEGACAO_ADMIN = [
  { to: '/admin', rotulo: 'Visão geral', descricao: 'Acesse as áreas da administração e gerencie os conselhos.' },
  { to: '/admin/usuarios', rotulo: 'Usuários', descricao: 'Consulte contas, ajuste cadastros e controle o acesso à plataforma.' },
  { to: '/admin/cupons', rotulo: 'Cupons', descricao: 'Organize descontos para planos de clínicas, com validade e limites opcionais.' },
  { to: '/admin/estatisticas', rotulo: 'Estatísticas', descricao: 'Acompanhe os usuários cadastrados e a situação das contas.' },
] as const;
export const OPCOES_PAPEL = [
  { value: 'PACIENTE', label: 'Paciente' }, { value: 'FISIOTERAPEUTA', label: 'Fisioterapeuta' },
  { value: 'ADMINISTRADOR', label: 'Administrador' },
];
export const OPCOES_SITUACAO = [
  { value: '', label: 'Todas as situações' }, { value: 'ATIVO', label: 'Ativa' },
  { value: 'INATIVO', label: 'Inativa' }, { value: 'BLOQUEADO', label: 'Bloqueada' },
  { value: 'DESABILITADO', label: 'Desativada pelo usuário' },
];
export const ROTULO_SITUACAO: Record<string, string> = {
  ATIVO: 'Ativa', INATIVO: 'Inativa', BLOQUEADO: 'Bloqueada', DESABILITADO: 'Desativada pelo usuário',
};
export const ROTULO_CUPOM: Record<string, string> = {
  ATIVO: 'Ativo', AGENDADO: 'Agendado', EXPIRADO: 'Expirado', DESATIVADO: 'Desativado',
};
export const ESTATISTICAS_FUTURAS = [
  { titulo: 'Clínicas', descricao: 'Clínicas ativas e distribuição por plano.' },
  { titulo: 'Tratamentos', descricao: 'Tratamentos ativos e evolução do uso.' },
  { titulo: 'Cupons e receita', descricao: 'Descontos aplicados e valores das assinaturas.' },
];
