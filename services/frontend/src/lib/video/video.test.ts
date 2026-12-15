import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { enderecoDoPlayer, servicoDoVideo } from './video.ts';

describe('vídeo de apoio dentro da tela', () => {
  it('YouTube, nos dois formatos, vai para o player sem cookies', () => {
    assert.equal(enderecoDoPlayer('https://www.youtube.com/watch?v=abc_12-X&t=30'), 'https://www.youtube-nocookie.com/embed/abc_12-X');
    assert.equal(enderecoDoPlayer('https://youtu.be/abc123'), 'https://www.youtube-nocookie.com/embed/abc123');
  });

  it('Vimeo vai para o player pelo número', () => {
    assert.equal(enderecoDoPlayer('https://vimeo.com/76979871'), 'https://player.vimeo.com/video/76979871');
    assert.equal(enderecoDoPlayer('https://vimeo.com/canal/x'), null);
  });

  it('outro serviço, link quebrado ou id estranho não vira player', () => {
    assert.equal(enderecoDoPlayer('https://exemplo.com/watch?v=abc'), null);
    assert.equal(enderecoDoPlayer('não é link'), null);
    assert.equal(enderecoDoPlayer('https://www.youtube.com/watch?v=a"><script>'), null);
    assert.equal(servicoDoVideo('https://youtu.be/x'), 'YouTube');
    assert.equal(servicoDoVideo('https://vimeo.com/1'), 'Vimeo');
  });
});
