import { api } from '../../lib/api';
import type { ConviteAceito, ConviteDto, PaginaDoConvite, PapelDoConvite } from './types';

/* As rotas do convite (CLI-L1). Na demo, a API de demonstração responde a estes caminhos. */

export const caminhoDoConvite = (codigo: string) => `/api/convites/${encodeURIComponent(codigo)}`;

/** A página que o link abre: pública, e com mais detalhe para quem tem sessão de paciente. */
export const lerConvite = (codigo: string) => api<PaginaDoConvite>(caminhoDoConvite(codigo));

export const aceitarConvite = (codigo: string) => api<ConviteAceito>(`${caminhoDoConvite(codigo)}/aceitar`, { method: 'POST' });

/** Convidar pela equipe ou por Pacientes: paciente vira paciente da clínica sem conta na hora. */
export const convidar = (clinicaId: string, convite: { papel: PapelDoConvite; nome?: string; email?: string; telefone?: string }) =>
  api<ConviteDto>(`/api/clinicas/${clinicaId}/convites`, { method: 'POST', body: convite });

/** "Convidar" ou "Reenviar" no paciente sem conta: o mesmo link, para o contato de agora. */
export const convidarPaciente = (clinicaId: string, vinculoId: string) =>
  api<ConviteDto>(`/api/clinicas/${clinicaId}/pacientes/${vinculoId}/convite`, { method: 'POST' });

export const editarContato = (clinicaId: string, vinculoId: string, contato: { nome: string; telefone?: string; email?: string }) =>
  api<void>(`/api/clinicas/${clinicaId}/pacientes/${vinculoId}/contato`, { method: 'PUT', body: contato });

/** Onde o código do convite espera enquanto a pessoa cria a conta ou entra (AuthShell, cadastro). */
export const CHAVE_DO_CONVITE = 'clinplay:convite';
