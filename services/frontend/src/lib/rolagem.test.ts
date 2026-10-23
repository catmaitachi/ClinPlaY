import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Location } from 'react-router-dom';
import { chaveDaRolagem } from './rolagem.ts';

const local = (pathname: string, key: string): Location => ({ pathname, key, search: '', hash: '', state: null });

describe('chaveDaRolagem', () => {
  it('na carga de página inteira, separa as telas pelo endereço', () => {
    assert.notEqual(chaveDaRolagem(local('/dashboard', 'default')), chaveDaRolagem(local('/perfil', 'default')));
  });

  it('dentro do app, usa a chave da entrada do histórico', () => {
    assert.equal(chaveDaRolagem(local('/consultas', 'k3x9')), 'k3x9');
  });
});
