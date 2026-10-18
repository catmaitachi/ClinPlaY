import { CONTAGEM_INICIAL, type ConfiguracaoDeTempos, duracaoDaExecucao } from '../../lib/minijogos/roteiro.ts';
import type { BarraDto } from './types.ts';

/*
 * Como as telas de acompanhamento dizem datas, tempos e estados em português.
 * Puro e testado: as regras (o que está liberado, a barra) vêm prontas do
 * servidor; aqui só se escolhe a frase. Datas montadas à mão, sem `Intl`, que
 * em pt-BR põe pontos ("qui., 21 de out.") e muda de navegador para navegador.
 */

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function partes(iso: string) {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return { ano, mes, dia, semana: new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay() };
}

function diasEntre(deISO: string, ateISO: string): number {
  const a = partes(deISO);
  const b = partes(ateISO);
  return Math.round((Date.UTC(b.ano, b.mes - 1, b.dia) - Date.UTC(a.ano, a.mes - 1, a.dia)) / 86_400_000);
}

/** "qui, 22 out". */
export function dataCurta(iso: string): string {
  const { dia, mes, semana } = partes(iso);
  return `${DIAS[semana]}, ${dia} ${MESES[mes - 1]}`;
}

/** Hoje no relógio do aparelho, em ISO. */
export function hojeISO(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
}

/** Quando um exercício bloqueado volta a liberar. */
export function quandoLibera(proximaLiberacao: string, hoje: string): string {
  const faltam = diasEntre(hoje, proximaLiberacao);
  if (faltam <= 1) return 'amanhã';
  if (faltam < 7) return `em ${faltam} dias`;
  return dataCurta(proximaLiberacao);
}

/** "hoje, 15:00", "amanhã, 08:30" ou "qua, 21 out, 09:30". */
export function quandoEhAConsulta(instante: string, hoje: string): string {
  const hora = instante.slice(11, 16);
  const faltam = diasEntre(hoje, instante);
  if (faltam === 0) return `hoje, ${hora}`;
  if (faltam === 1) return `amanhã, ${hora}`;
  return `${dataCurta(instante)}, ${hora}`;
}

/** "2 séries de 3". */
export function resumoDaConfig(c: ConfiguracaoDeTempos): string {
  return `${c.series} ${c.series === 1 ? 'série' : 'séries'} de ${c.repeticoes}`;
}

/** Quanto a execução dura, com a contagem inicial: "47 s", "3 min 7 s", "2 min". */
export function duracaoAproximada(c: ConfiguracaoDeTempos): string {
  const total = CONTAGEM_INICIAL + duracaoDaExecucao(c);
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  if (minutos === 0) return `${segundos} s`;
  return segundos === 0 ? `${minutos} min` : `${minutos} min ${segundos} s`;
}

export function intervaloPorExtenso(dias: number): string {
  return dias === 1 ? 'todo dia' : `a cada ${dias} dias`;
}

/**
 * Leitura da barra para quem tem pressa, ao lado de "esperado hoje": em dia só
 * quando alcança a marca; até 5 pontos atrás, quase; além disso, atrás. Uma
 * etiqueta "em dia" ao lado de um número visivelmente atrás da marca seria a tela
 * se contradizendo. Os dois números vêm do servidor.
 */
export function situacaoDaBarra(barra: BarraDto | null): 'em-dia' | 'quase' | 'atras' | 'sem-dado' {
  if (!barra || barra.percentual === null) return 'sem-dado';
  if (barra.percentual >= barra.esperadoHoje) return 'em-dia';
  return barra.percentual >= barra.esperadoHoje - 5 ? 'quase' : 'atras';
}

/**
 * O prazo de vários dias acaba hoje. Com intervalo de 1 dia o prazo é sempre o
 * próprio dia, e marcar todos os diários como "último dia" seria ruído.
 */
export function ehUltimoDia(p: { prazoAte: string; intervaloDias: number }, hoje: string): boolean {
  return p.intervaloDias > 1 && p.prazoAte <= hoje;
}

/** A lista do dia: feedback pendente, depois o último dia de um prazo longo, depois o resto pelo nome. */
export function ordenarParaHoje<T extends { nome: string; prazoAte: string; intervaloDias: number; feedbackPendente: boolean }>(
  itens: T[],
  hoje: string,
): T[] {
  const peso = (x: T) => (x.feedbackPendente ? 0 : ehUltimoDia(x, hoje) ? 1 : 2);
  return [...itens].sort((a, b) => peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'pt-BR'));
}
