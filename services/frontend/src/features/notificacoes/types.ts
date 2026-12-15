/* O contrato de GET/PUT /api/me/notificacoes (RF06; NOT-03), o mesmo de
   `modules/notificacoes/dtos/LembretesDtos.java` e da demo. */

/** A escolha de uma clínica: decide se os exercícios dela entram no lembrete (NOT-P2). */
export type LembreteDaClinica = { clinicaId: string; nome: string; ligados: boolean };

/**
 * A preferência geral e uma linha por clínica em que a pessoa é paciente hoje. O padrão
 * é desligado (NOT-P1); `horario` vem sempre, "09:00" quando nunca foi escolhido (NOT-Q3).
 */
export type Lembretes = { ligados: boolean; horario: string; fuso: string | null; clinicas: LembreteDaClinica[] };

/** Campo ausente fica como está; as clínicas que não vierem também. */
export type PedidoDeLembretes = {
  ligados?: boolean;
  horario?: string;
  fuso?: string | null;
  clinicas?: Array<{ clinicaId: string; ligados: boolean }>;
};
