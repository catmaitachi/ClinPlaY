/**
 * Quando algo aconteceu, como o trilho ao vivo diz: "agora" nos dois primeiros
 * minutos, a hora no resto do dia, "ontem" e, antes disso, o dia e o mês.
 * `quando` é `AAAA-MM-DDTHH:MM:SS` local, ou só a data quando a hora não é conhecida.
 */
export function quandoFoi(quando: string, agora: Date): string {
  const [data, hora] = quando.split('T');
  const hoje = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
  const ontem = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1);
  const ontemISO = `${ontem.getFullYear()}-${String(ontem.getMonth() + 1).padStart(2, '0')}-${String(ontem.getDate()).padStart(2, '0')}`;
  if (data === hoje) {
    if (!hora) return 'hoje';
    const [h, m] = hora.split(':').map(Number);
    const minutos = agora.getHours() * 60 + agora.getMinutes() - (h * 60 + m);
    return minutos >= 0 && minutos < 2 ? 'agora' : hora.slice(0, 5);
  }
  if (data === ontemISO) return 'ontem';
  const [, mes, dia] = data.split('-');
  return `${dia}/${mes}`;
}

/** O grupo do dia, para listas agrupadas: "Hoje", "Ontem" ou "15/10". */
export function grupoDoDia(quando: string, agora: Date): string {
  const rotulo = quandoFoi(quando.slice(0, 10), agora);
  return rotulo === 'hoje' ? 'Hoje' : rotulo === 'ontem' ? 'Ontem' : rotulo;
}

const DATA_COMPLETA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

/** "17 de outubro de 2025", para datas de ficha (paciente desde, vínculo desde). */
export function dataCompleta(iso: string): string {
  return DATA_COMPLETA.format(new Date(`${iso.slice(0, 10)}T12:00:00`));
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "7 mar 2025": a mesma data em coluna de lista, onde a forma por extenso quebraria a linha. */
export function dataAbreviada(iso: string): string {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return `${dia} ${MESES[mes - 1]} ${ano}`;
}

/**
 * Há quanto tempo, em uma unidade só: "hoje", "12 dias", "8 meses", "2 anos". Para o
 * número grande do detalhe ("Paciente há 8 meses"), onde a data por extenso não cabe.
 */
export function tempoDesde(iso: string, agora: Date): string {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  const dias = Math.round((new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime() - new Date(ano, mes - 1, dia).getTime()) / 86_400_000);
  if (dias <= 0) return 'hoje';
  let meses = (agora.getFullYear() - ano) * 12 + agora.getMonth() - (mes - 1);
  if (agora.getDate() < dia) meses -= 1;
  if (meses < 1) return dias === 1 ? '1 dia' : `${dias} dias`;
  if (meses < 12) return meses === 1 ? '1 mês' : `${meses} meses`;
  const anos = Math.floor(meses / 12);
  return anos === 1 ? '1 ano' : `${anos} anos`;
}
