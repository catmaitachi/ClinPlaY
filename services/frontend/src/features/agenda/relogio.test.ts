import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { eixoDoDia, faltamTexto, horaDosMinutos } from './relogio.ts';

const HOJE = '2026-10-21';
const c = (hora: string, dia = HOJE) => ({ id: hora, quando: `${dia}T${hora}:00` });
const resumo = (linhas: ReturnType<typeof eixoDoDia<{ id: string; quando: string }>>) =>
  linhas.map((l) => (l.tipo === 'agora' ? `agora ${horaDosMinutos(l.minutos)}` : `${l.consulta.id} ${l.estado}${l.mostraHora ? ' h' : ''}`));

describe('relógio do dia', () => {
  it('põe a marca do agora entre a última que passou e a próxima, em ordem', () => {
    const r = eixoDoDia([c('16:00'), c('09:00'), c('14:30'), c('09:40')], HOJE, HOJE, 14 * 60 + 12);
    assert.deepEqual(resumo(r), ['09:00 passou h', '09:40 passou', 'agora 14:12', '14:30 proxima h', '16:00 adiante h']);
    const proxima = r.find((l) => l.tipo === 'consulta' && l.estado === 'proxima');
    assert.equal(proxima?.tipo === 'consulta' && proxima.faltam, 18);
  });

  it('escreve de novo a hora depois da marca, mesmo sendo a mesma hora', () => {
    const r = eixoDoDia([c('14:00'), c('14:30')], HOJE, HOJE, 14 * 60 + 10);
    assert.deepEqual(resumo(r), ['14:00 passou h', 'agora 14:10', '14:30 proxima h']);
  });

  it('a consulta na hora exata ainda é a próxima, e a marca vem antes dela', () => {
    const r = eixoDoDia([c('10:00')], HOJE, HOJE, 600);
    assert.deepEqual(resumo(r), ['agora 10:00', '10:00 proxima h']);
  });

  it('com todas passadas, a marca fecha o dia', () => {
    assert.deepEqual(resumo(eixoDoDia([c('08:00')], HOJE, HOJE, 20 * 60)), ['08:00 passou h', 'agora 20:00']);
  });

  it('em outro dia não há marca: o passado passou, o que vem está adiante', () => {
    assert.deepEqual(resumo(eixoDoDia([c('08:00', '2026-10-20')], '2026-10-20', HOJE, 600)), ['08:00 passou h']);
    assert.deepEqual(resumo(eixoDoDia([c('08:00', '2026-10-22')], '2026-10-22', HOJE, 600)), ['08:00 adiante h']);
  });

  it('dia sem consulta não tem linha nenhuma', () => {
    assert.deepEqual(eixoDoDia([], HOJE, HOJE, 600), []);
  });

  it('diz quanto falta em minutos e horas', () => {
    assert.equal(faltamTexto(0), 'agora');
    assert.equal(faltamTexto(18), 'em 18 min');
    assert.equal(faltamTexto(60), 'em 1 h');
    assert.equal(faltamTexto(125), 'em 2 h 05 min');
  });
});
