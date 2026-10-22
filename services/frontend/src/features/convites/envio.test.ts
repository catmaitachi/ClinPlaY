import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canaisDoEnvio, contatoDoConvite, estadoDoEnvio } from './envio.ts';
import type { ConviteDto } from './types.ts';

/** As telas recebem o telefone com espaço e hífen inquebráveis; o teste lê como texto comum. */
const comum = (t: string) => t.replace(/\u00a0/g, ' ').replace(/\u2011/g, '-');

const base: ConviteDto = {
  id: 'c1',
  codigo: 'abc',
  link: 'http://x/convite/abc',
  papel: 'PACIENTE',
  nome: 'Paula',
  email: null,
  telefone: '31998765432',
  situacao: 'PENDENTE',
  expiraEm: '2026-11-21',
  enviadoEm: null,
  envio: null,
};

test('contato legível junta telefone e e-mail', () => {
  assert.equal(comum(contatoDoConvite({ telefone: '31998765432', email: 'p@x.com' })), '(31) 99876-5432 e p@x.com');
});

test('canais saem do resumo do servidor, na ordem WhatsApp e e-mail', () => {
  assert.equal(canaisDoEnvio('EMAIL, WHATSAPP'), 'WhatsApp e e-mail');
  assert.equal(canaisDoEnvio('falhou: EMAIL: 500'), 'e-mail');
  assert.equal(canaisDoEnvio(null), '');
});

test('enviado diz por onde, para quem e quando (CLI-A19)', () => {
  const e = estadoDoEnvio({ ...base, enviadoEm: '2026-10-22T13:00:00Z', envio: 'WHATSAPP' });
  assert.deepEqual({ ...e, texto: comum(e.texto) }, { tom: 'ok', texto: 'Enviado por WhatsApp para (31) 99876-5432 em 22 out.' });
});

test('sem envio, a tela oferece copiar e reenviar', () => {
  assert.equal(estadoDoEnvio(base).tom, 'aviso');
  assert.match(comum(estadoDoEnvio(base).texto), /ainda não saiu para \(31\) 99876-5432/);
});

test('vencido pede para reenviar', () => {
  assert.equal(estadoDoEnvio({ ...base, situacao: 'EXPIRADO' }).texto, 'O convite venceu em 21 nov. Reenvie para valer mais 30 dias.');
});
