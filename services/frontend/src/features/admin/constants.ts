import type { NomeSimbolo } from '../../components/ui/Simbolo/Simbolo';

/**
 * Os destinos da administração, no menu lateral (e nas abas do celular), como os do
 * painel do profissional: um ícone e uma palavra. Num arquivo de dados, e não no JSX,
 * para acrescentar uma área não exigir abrir componente.
 */
export const NAVEGACAO_ADMIN: ReadonlyArray<{ to: string; rotulo: string; icone: NomeSimbolo; curto?: string }> = [
  // `curto` é o nome nas abas do celular: seis lado a lado em 375px, "Visão geral" quebrava em duas linhas.
  { to: '/admin', rotulo: 'Visão geral', icone: 'admin_panel_settings', curto: 'Geral' },
  { to: '/admin/usuarios', rotulo: 'Usuários', icone: 'groups' },
  { to: '/admin/clinicas', rotulo: 'Clínicas', icone: 'domain' },
  { to: '/admin/receita', rotulo: 'Receita', icone: 'payments' },
  { to: '/admin/conselhos', rotulo: 'Conselhos', icone: 'verified' },
  { to: '/admin/planos', rotulo: 'Planos', icone: 'workspace_premium' },
  { to: '/admin/cupons', rotulo: 'Cupons', icone: 'redeem' },
];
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
/* A situação da assinatura em palavras, e o tom da etiqueta: em atraso e aguardando pedem atenção. */
export const ROTULO_ASSINATURA: Record<import('./types').SituacaoAssinatura, string> = {
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  ATIVA: 'Ativa',
  EM_ATRASO: 'Em atraso',
  VENCIDA: 'Vencida',
  CANCELADA: 'Cancelada',
};
export const TOM_ASSINATURA: Partial<Record<import('./types').SituacaoAssinatura, 'ok' | 'aviso'>> = {
  ATIVA: 'ok',
  EM_ATRASO: 'aviso',
  AGUARDANDO_PAGAMENTO: 'aviso',
};
