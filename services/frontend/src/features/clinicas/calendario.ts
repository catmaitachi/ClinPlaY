/**
 * A grade de um mês para o calendário da agenda: semanas de segunda a domingo,
 * com os dias do mês anterior e do seguinte completando a primeira e a última.
 * Datas em ISO (`AAAA-MM-DD`), sem fuso: o dia é o do calendário.
 */
export type DiaDaGrade = { iso: string; dia: number; doMes: boolean };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function gradeDoMes(ano: number, mes: number): DiaDaGrade[][] {
  const primeiro = new Date(ano, mes, 1);
  // getDay: 0 é domingo. A semana da agenda começa na segunda.
  const recuo = (primeiro.getDay() + 6) % 7;
  const inicio = new Date(ano, mes, 1 - recuo);
  const semanas: DiaDaGrade[][] = [];
  const cursor = new Date(inicio);
  do {
    const semana: DiaDaGrade[] = [];
    for (let i = 0; i < 7; i++) {
      semana.push({ iso: iso(cursor), dia: cursor.getDate(), doMes: cursor.getMonth() === mes });
      cursor.setDate(cursor.getDate() + 1);
    }
    semanas.push(semana);
  } while (cursor.getMonth() === mes);
  return semanas;
}

const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/** "Outubro de 2026": só a primeira letra maiúscula (o "de" fica minúsculo). */
export function nomeDoMes(ano: number, mes: number): string {
  const nome = NOME_DO_MES.format(new Date(ano, mes, 1));
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

export const DIAS_DA_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const;
