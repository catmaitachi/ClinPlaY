/**
 * O contrato da agenda (`spec/modulos/agenda.md`), o mesmo do backend
 * (`modules/agenda/dtos/AgendaDtos.java`) e da demo (`lib/demo/servidor.ts`).
 * Datas sem fuso: são as da clínica.
 */

export type SituacaoDaConsulta = 'MARCADA' | 'CONFIRMADA' | 'CANCELADA';

/**
 * O paciente da consulta. `vinculoId` nulo é paciente sem cadastro (AGE-L1): o nome e o
 * contato são os que a clínica digitou. Com o modo seguro, o nome vem abreviado e o
 * contato nulo.
 */
/** O paciente da consulta é sempre um paciente da clínica, com ou sem conta (CLI-L1). */
export type PacienteDaConsulta = {
  vinculoId: string;
  nome: string;
  avatar: string | null;
  telefone: string | null;
  email: string | null;
  semConta: boolean;
};

export type TratamentoDaConsulta = { id: string; titulo: string };

/** Uma consulta na agenda da clínica. `editavel`: quem lê pode remarcar e cancelar agora. */
export type Consulta = {
  id: string;
  /** O começo, `AAAA-MM-DDTHH:MM:SS`. */
  quando: string;
  duracaoMin: number;
  situacao: SituacaoDaConsulta;
  paciente: PacienteDaConsulta;
  profissional: { vinculoId: string; nome: string; avatar: string | null };
  tratamento: TratamentoDaConsulta | null;
  editavel: boolean;
};

/** A clínica da consulta; `fuso` é o IANA dela, em que o dia e a hora da consulta valem (RF34). */
export type ClinicaDaConsulta = { id: string; nome: string; fuso: string };

/** O que o paciente vê da própria consulta (AGE-07), de qualquer clínica. */
export type MinhaConsulta = {
  id: string;
  quando: string;
  duracaoMin: number;
  situacao: SituacaoDaConsulta;
  clinica: ClinicaDaConsulta;
  profissional: string;
  tratamento: TratamentoDaConsulta | null;
  /** A partir de quando a presença se confirma: 24 horas antes do começo (AGE-A09). */
  confirmaAPartirDe: string;
  podeConfirmar: boolean;
  podeCancelar: boolean;
};

/** Quem a busca do formulário oferece, com os acompanhamentos ativos de cada um. */
export type PacienteParaAgendar = { vinculoId: string; nome: string; avatar: string | null; acompanhamentos: TratamentoDaConsulta[]; semConta: boolean };

/** Para quem a pessoa marca: ela mesma (`eu`) e, com a permissão de agenda, a equipe. */
export type ProfissionalParaAgendar = { vinculoId: string; nome: string; avatar: string | null; eu: boolean };

/** Uma faixa de atendimento: `diaSemana` de 1 (segunda) a 7 (domingo), horas `HH:MM`. */
export type Faixa = { id?: string; diaSemana: number; inicio: string; fim: string; duracaoMin: number };

export type HorariosDoProfissional = { profissionalVinculoId: string; faixas: Faixa[] };

export type PacienteSemCadastro = { nome: string; telefone?: string; email?: string };

/** O paciente é `pacienteVinculoId`, ou `pacienteSemCadastro`, ou (sem os dois) o do `acompanhamentoId`. */
export type PedidoDeConsulta = {
  profissionalVinculoId?: string;
  pacienteVinculoId?: string;
  pacienteSemCadastro?: PacienteSemCadastro;
  acompanhamentoId?: string;
  data: string;
  hora: string;
  duracaoMin?: number;
};

export type Remarcacao = { data: string; hora: string; duracaoMin?: number };

/**
 * Um tratamento do paciente para o qual ele pode marcar (RF30, AGE-L7): quem atende é o
 * profissional responsável por ele. `proximaConsulta` é a que já existe à frente;
 * `temHorarios` é falso quando o profissional não abriu faixas de atendimento.
 */
export type TratamentoParaMarcar = {
  id: string;
  titulo: string;
  clinica: ClinicaDaConsulta;
  profissional: { vinculoId: string; nome: string; avatar: string | null };
  proximaConsulta: string | null;
  temHorarios: boolean;
};

/** Um horário em que o paciente pode marcar: o começo (`AAAA-MM-DDTHH:MM:SS`) e a duração, os da faixa. */
export type HorarioLivre = { quando: string; duracaoMin: number };

/** O paciente marca: o tratamento diz com quem e onde; a duração é a da faixa. */
export type PedidoDoPaciente = { acompanhamentoId: string; data: string; hora: string };
