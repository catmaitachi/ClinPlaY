/*
 * O contrato do convite (spec/modulos/clinicas.md, CLI-L1): um link com código, enviado
 * pelo sistema ao contato da pessoa e aceito na página do convite. A API real e a de
 * demonstração respondem nestes formatos.
 */

export type SituacaoDoConvite = 'PENDENTE' | 'ACEITO' | 'EXPIRADO' | 'REVOGADO';

export type PapelDoConvite = 'PACIENTE' | 'PROFISSIONAL';

/** O convite visto por quem convidou. */
export type ConviteDto = {
  id: string;
  codigo: string;
  /** O endereço que a pessoa abre. */
  link: string;
  papel: PapelDoConvite;
  nome: string | null;
  email: string | null;
  telefone: string | null;
  situacao: SituacaoDoConvite;
  /** `AAAA-MM-DD`, no fuso da clínica. */
  expiraEm: string | null;
  /** O último envio que saiu por algum canal; nulo se nenhum saiu ainda. */
  enviadoEm: string | null;
  /** O resumo do último envio ("EMAIL, WHATSAPP", ou a falha); nulo antes do primeiro. */
  envio: string | null;
};

/** No da lista de Pacientes: o estado do convite de quem não tem conta. */
export type EstadoDoConvite = 'ENVIADO' | 'NAO_ENVIADO' | 'EXPIRADO';

export type PaginaDoConvite = {
  codigo: string;
  papel: PapelDoConvite;
  situacao: SituacaoDoConvite;
  clinica: { id: string; nome: string; cidade: string; uf: string; especialidade: string };
  /** Quem convidou; nulo se a conta dele saiu. */
  convidouPor: string | null;
  /** Como quem convidou chamou a pessoa. */
  nome: string | null;
  expiraEm: string | null;
  /** Quantos acompanhamentos esperam o paciente. */
  esperando: number;
  /** Os títulos, só para quem abriu com a sessão de um paciente (são dado de saúde). */
  acompanhamentos: Array<{ titulo: string; profissional: string; comPreco: boolean }>;
};

export type ConviteAceito = { clinicaId: string; papel: PapelDoConvite };
