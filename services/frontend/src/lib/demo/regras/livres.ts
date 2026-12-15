import { type Dia } from './dias.ts';

/**
 * Os horários em que o paciente pode marcar (RF30, AGE-A13), a mesma conta do
 * `HorariosLivres.java`: cada faixa se corta no passo da duração dela, a partir do começo,
 * e só entra o horário que termina até o fim da faixa; sai o que cruza uma consulta não
 * cancelada do mesmo profissional e o que não está à frente de agora. Os dois testes citam
 * o mesmo critério, e uma divergência entre eles é defeito de um dos lados.
 */

export type FaixaParaLivres = { diaSemana: number; inicio: string; fim: string; duracaoMin: number };
export type Ocupada = { dia: Dia; hora: string; duracaoMin: number };
export type Livre = { dia: Dia; hora: string; duracaoMin: number };

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** 1 = segunda ... 7 = domingo (ISO), do dia contado desde 1970-01-01 (uma quinta). */
const diaDaSemana = (dia: Dia) => ((((dia + 3) % 7) + 7) % 7) + 1;

/** `agora` é o dia e os minutos desde a meia-noite, no fuso da clínica. */
export function horariosLivres(
  faixas: readonly FaixaParaLivres[],
  ocupadas: readonly Ocupada[],
  de: Dia,
  ate: Dia,
  agora: { dia: Dia; minutos: number },
): Livre[] {
  const livres: Livre[] = [];
  for (let dia = de; dia <= ate; dia++) {
    const doDia = ocupadas.filter((o) => o.dia === dia);
    for (const f of faixas) {
      if (f.diaSemana !== diaDaSemana(dia) || f.duracaoMin <= 0) continue;
      for (let inicio = minutos(f.inicio); inicio + f.duracaoMin <= minutos(f.fim); inicio += f.duracaoMin) {
        const passou = dia < agora.dia || (dia === agora.dia && inicio <= agora.minutos);
        const cruza = doDia.some((o) => minutos(o.hora) < inicio + f.duracaoMin && inicio < minutos(o.hora) + o.duracaoMin);
        if (!passou && !cruza) livres.push({ dia, hora: hhmm(inicio), duracaoMin: f.duracaoMin });
      }
    }
  }
  return livres.sort((x, y) => x.dia - y.dia || x.hora.localeCompare(y.hora));
}
