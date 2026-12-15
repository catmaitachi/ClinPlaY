import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { descreverDispositivo, ultimoAcesso } from './dispositivos.ts';

describe('descreverDispositivo', () => {
  it('junta navegador e sistema numa frase', () => {
    assert.deepEqual(descreverDispositivo({ tipo: 'COMPUTADOR', navegador: 'Chrome', sistema: 'Windows' }), {
      nome: 'Chrome no Windows', icone: 'computer',
    });
  });

  it('usa só o que veio quando falta um dos dois', () => {
    assert.equal(descreverDispositivo({ tipo: 'CELULAR', sistema: 'iOS' }).nome, 'Celular com iOS');
    assert.equal(descreverDispositivo({ tipo: 'TABLET', navegador: 'Safari' }).nome, 'Safari');
  });

  it('não inventa nome para o que o servidor não reconheceu', () => {
    assert.deepEqual(descreverDispositivo({ tipo: 'DESCONHECIDO' }), { nome: 'Aparelho não identificado', icone: 'devices' });
  });

  it('escolhe o ícone pelo tipo', () => {
    assert.equal(descreverDispositivo({ tipo: 'CELULAR' }).icone, 'smartphone');
    assert.equal(descreverDispositivo({ tipo: 'TABLET' }).icone, 'tablet');
  });
});

describe('ultimoAcesso', () => {
  const agora = new Date('2026-10-19T15:00:00Z');

  it('diz "agora" no primeiro minuto', () => {
    assert.equal(ultimoAcesso('2026-10-19T14:59:30Z', agora), 'agora');
  });

  it('conta minutos, horas e dias em português', () => {
    assert.equal(ultimoAcesso('2026-10-19T14:45:00Z', agora), 'há 15 minutos');
    assert.equal(ultimoAcesso('2026-10-19T12:00:00Z', agora), 'há 3 horas');
    assert.equal(ultimoAcesso('2026-10-18T15:00:00Z', agora), 'ontem');
    assert.equal(ultimoAcesso('2026-10-14T15:00:00Z', agora), 'há 5 dias');
  });

  it('sem data, não chuta', () => {
    assert.equal(ultimoAcesso(undefined, agora), 'sem registro');
  });
});
