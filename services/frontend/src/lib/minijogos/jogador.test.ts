import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type Acao, type EstadoDoJogador, momentoAtual, reduzir } from './jogador.ts';
import { CONFIGURACAO_DE_EXEMPLO, CONTAGEM_INICIAL, duracaoDaExecucao } from './roteiro.ts';

const config = CONFIGURACAO_DE_EXEMPLO;
const total = CONTAGEM_INICIAL + duracaoDaExecucao(config); // 49 s
const ms = (s: number) => s * 1000;

function aplicar(estado: EstadoDoJogador, ...acoes: Acao[]): EstadoDoJogador {
  return acoes.reduce(reduzir, estado);
}

const rodando = (agora = 0) => reduzir({ tag: 'pronto' }, { tipo: 'iniciar', config, agora });

describe('jogador', () => {
  it('iniciar começa a rodar do zero, na contagem', () => {
    const e = rodando(500);
    assert.equal(e.tag, 'rodando');
    assert.equal(momentoAtual(e)?.fase, 'contagem');
  });

  it('o tique avança pelo relógio injetado', () => {
    const e = aplicar(rodando(0), { tipo: 'tique', agora: ms(5) });
    assert.equal(e.tag, 'rodando');
    assert.equal(momentoAtual(e)?.fase, 'ida');
  });

  it('MIN-A05 não existe ação que pule o descanso', () => {
    // @ts-expect-error `pular` não é uma ação do jogador.
    const pular: Acao = { tipo: 'pular', agora: 0 };
    void pular;

    // No meio do primeiro descanso (3 s de contagem + 18 s de série + 2 s).
    let e = aplicar(rodando(0), { tipo: 'tique', agora: ms(23) });
    assert.equal(momentoAtual(e)?.fase, 'descanso');
    // Pausar e retomar várias vezes não encurta o descanso: só o relógio real anda.
    e = aplicar(
      e,
      { tipo: 'pausar', agora: ms(23) },
      { tipo: 'retomar', agora: ms(24) },
      { tipo: 'tique', agora: ms(24.5) },
      { tipo: 'pausar', agora: ms(24.5) },
      { tipo: 'retomar', agora: ms(30) },
      { tipo: 'tique', agora: ms(30.1) },
    );
    assert.equal(momentoAtual(e)?.fase, 'descanso');
  });

  it('MIN-A06 sair descarta a execução', () => {
    const e = aplicar(rodando(0), { tipo: 'tique', agora: ms(10) }, { tipo: 'sair' });
    assert.equal(e.tag, 'abandonado');
    assert.equal(momentoAtual(e), null);
    const depois = aplicar(e, { tipo: 'retomar', agora: ms(11) }, { tipo: 'tique', agora: ms(100) });
    assert.equal(depois.tag, 'abandonado');
  });

  it('MIN-A07 aba oculta pausa sozinho e continua pausado até retomar', () => {
    let e = aplicar(rodando(0), { tipo: 'tique', agora: ms(10) }, { tipo: 'abaOculta', agora: ms(12) });
    assert.equal(e.tag, 'pausado');
    assert.equal(e.tag === 'pausado' && e.motivo, 'aba');
    const congelado = momentoAtual(e);
    e = aplicar(e, { tipo: 'tique', agora: ms(300) });
    assert.equal(e.tag, 'pausado');
    assert.deepEqual(momentoAtual(e), congelado);
    e = aplicar(e, { tipo: 'retomar', agora: ms(300) }, { tipo: 'tique', agora: ms(301) });
    assert.equal(e.tag, 'rodando');
    assert.equal(e.tag === 'rodando' && Math.round(e.decorrido), 13);
  });

  it('pausar e retomar não perdem tempo, e o tempo pausado não conta', () => {
    const e = aplicar(
      rodando(0),
      { tipo: 'tique', agora: ms(4) },
      { tipo: 'pausar', agora: ms(6) },
      { tipo: 'retomar', agora: ms(60) },
      { tipo: 'tique', agora: ms(61) },
    );
    assert.equal(e.tag === 'rodando' && e.decorrido, 7);
  });

  it('tique grande demais não pula o fim', () => {
    const e = aplicar(rodando(0), { tipo: 'tique', agora: ms(600) });
    assert.equal(e.tag, 'concluido');
    assert.equal(momentoAtual(e)?.fase, 'concluida');
    assert.equal(momentoAtual(e)?.restaTotal, 0);
  });

  it('conclui no momento exato da última volta', () => {
    const quase = aplicar(rodando(0), { tipo: 'tique', agora: ms(total - 0.01) });
    assert.equal(quase.tag, 'rodando');
    const fim = aplicar(quase, { tipo: 'tique', agora: ms(total) });
    assert.equal(fim.tag, 'concluido');
  });

  it('pronto não tem momento e ignora tique', () => {
    const e = reduzir({ tag: 'pronto' }, { tipo: 'tique', agora: 1 });
    assert.equal(e.tag, 'pronto');
    assert.equal(momentoAtual(e), null);
  });
});
