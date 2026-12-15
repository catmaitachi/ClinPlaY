import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CPF_INCOMPLETO, CPF_INVALIDO, cpfValido, formatarCpf, problemaDoCpf } from './cpf.ts';

/* Os mesmos números do `CpfTest` do backend: exemplos públicos de documentação,
   conferidos à mão pela conta do módulo 11. 123.456.789-09 cobre o resto menor que 2. */
describe('CPF do profissional (RNF13)', () => {
  it('IDE-A13: aceita CPF com dígitos verificadores corretos, com ou sem máscara', () => {
    assert.equal(cpfValido('52998224725'), true);
    assert.equal(cpfValido('111.444.777-35'), true);
    assert.equal(cpfValido('123.456.789-09'), true);
  });

  it('IDE-A13: recusa dígito errado, tamanho errado e sequência repetida', () => {
    assert.equal(cpfValido('52998224724'), false);
    assert.equal(cpfValido('52998224735'), false);
    assert.equal(cpfValido('5299822472'), false);
    assert.equal(cpfValido('529982247250'), false);
    assert.equal(cpfValido('111.111.111-11'), false);
    assert.equal(cpfValido(''), false);
  });

  it('a máscara acompanha a digitação e para nos 11 dígitos', () => {
    assert.equal(formatarCpf('123'), '123');
    assert.equal(formatarCpf('1234'), '123.4');
    assert.equal(formatarCpf('1234567'), '123.456.7');
    assert.equal(formatarCpf('12345678909'), '123.456.789-09');
    assert.equal(formatarCpf('123.456.789-0999'), '123.456.789-09');
  });

  it('a frase do campo: nada quando vazio ou certo, falta quando incompleto, conta quando errado', () => {
    assert.equal(problemaDoCpf(''), '');
    assert.equal(problemaDoCpf('123.456'), CPF_INCOMPLETO);
    assert.equal(problemaDoCpf('123.456.789-00'), CPF_INVALIDO);
    assert.equal(problemaDoCpf('123.456.789-09'), '');
  });
});
