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
