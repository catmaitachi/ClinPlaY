import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { linkDoGoogleAgenda } from './googleAgenda.ts';
import type { MinhaConsulta } from './types.ts';

const consulta = (quando: string, duracaoMin: number): MinhaConsulta => ({
  id: 'c1',
  quando,
  duracaoMin,
  situacao: 'MARCADA',
  clinica: { id: 'movimento', nome: 'Clínica Movimento', fuso: 'America/Sao_Paulo' },
  profissional: 'Rafael Moreira',
  tratamento: { id: 'a1', titulo: 'Reabilitação do joelho direito' },
  confirmaAPartirDe: '2026-11-18T09:40:00',
  podeConfirmar: false,
  podeCancelar: true,
});

const ler = (link: string) => new URL(link);

describe('consulta no Google Agenda (RF34)', () => {
  it('AGE-A15: abre o modelo de evento do Google com início e fim no fuso da clínica', () => {
    const url = ler(linkDoGoogleAgenda(consulta('2026-11-19T09:40:00', 50), 'https://app.exemplo'));
    assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
    assert.equal(url.searchParams.get('action'), 'TEMPLATE');
    assert.equal(url.searchParams.get('dates'), '20261119T094000/20261119T103000');
    assert.equal(url.searchParams.get('ctz'), 'America/Sao_Paulo');
    assert.equal(url.searchParams.get('text'), 'Consulta na Clínica Movimento');
    assert.equal(url.searchParams.get('location'), 'Clínica Movimento');
    assert.match(url.searchParams.get('details') ?? '', /Rafael Moreira[\s\S]*https:\/\/app\.exemplo\/consultas$/);
  });

  it('AGE-A15: o fim que passa da meia-noite vira o dia seguinte', () => {
    const url = ler(linkDoGoogleAgenda(consulta('2026-12-31T23:30:00', 60), 'https://app.exemplo'));
    assert.equal(url.searchParams.get('dates'), '20261231T233000/20270101T003000');
  });

  it('AGE-A15: o nome do tratamento, que é dado de saúde, não vai para o evento', () => {
    const link = linkDoGoogleAgenda(consulta('2026-11-19T09:40:00', 50), 'https://app.exemplo');
    assert.ok(!decodeURIComponent(link.replaceAll('+', ' ')).includes('joelho'));
  });
});
