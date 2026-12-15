import type { MinhaConsulta } from './types.ts';

/**
 * O link que põe a consulta no Google Agenda da pessoa (RF34, `[D:AGE-L8]`).
 *
 * É o modelo público de evento do Google (`calendar.google.com/calendar/render?action=TEMPLATE`),
 * e não a API dele: não há OAuth, não há token, nada nosso fica guardado no Google e o
 * servidor nem fica sabendo. A pessoa abre o link, confere o evento já preenchido e salva
 * na conta dela. Sincronizar de verdade (atualizar o evento quando a clínica remarcar)
 * continua fora do MVP.
 *
 * As horas vão SEM fuso, com `ctz` dizendo o da clínica: é o que faz o evento cair na hora
 * certa para quem abre de outro fuso, já que o dia e a hora da consulta são os da clínica.
 *
 * **O nome do tratamento NÃO vai para o evento**, e é decisão: ele é dado de saúde, e uma
 * agenda do Google costuma ser compartilhada com família e trabalho. Vão a clínica, o
 * profissional e o endereço desta tela, que é onde estão o resto e o "confirmar presença".
 */

const BASE = 'https://calendar.google.com/calendar/render';

const p2 = (n: number) => String(n).padStart(2, '0');

/** `AAAA-MM-DDTHH:MM` mais `minutos`, em `AAAAMMDDTHHMMSS`, sem fuso (a conta é de calendário). */
function carimbo(quando: string, minutos = 0): string {
  const [ano, mes, dia] = quando.slice(0, 10).split('-').map(Number);
  const [hora, minuto] = quando.slice(11, 16).split(':').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia, hora, minuto + minutos));
  return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}00`;
}

/** `origem` é a do app (`window.location.origin`), para o evento apontar de volta para as consultas. */
export function linkDoGoogleAgenda(c: MinhaConsulta, origem: string): string {
  const parametros = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Consulta na ${c.clinica.nome}`,
    dates: `${carimbo(c.quando)}/${carimbo(c.quando, c.duracaoMin)}`,
    ctz: c.clinica.fuso,
    details: `Consulta de fisioterapia com ${c.profissional}.\nMarcada pelo ClinPlaY: ${origem}/consultas`,
    location: c.clinica.nome,
  });
  return `${BASE}?${parametros.toString()}`;
}
