import { CONTAGEM_INICIAL, type ConfiguracaoDeTempos, type Momento, duracaoDaExecucao, momentoEm } from './roteiro.ts';

/*
 * A máquina do jogador (plano de minijogos, tarefa 3): pura e sem relógio
 * próprio. Quem a usa injeta `agora` em milissegundos monotônicos
 * (`performance.now()`), e o tempo da execução só anda com o relógio real entre
 * dois instantes em que ela estava rodando.
 *
 * Não existe ação de pular, adiantar ou encurtar: o descanso e as fases duram o
 * que a prescrição mandou (MIN-A05). Sair descarta a execução (MIN-A06), e a aba
 * oculta pausa sozinha e espera o retomar (MIN-A07).
 */
export type EstadoDoJogador =
  | { tag: 'pronto' }
  | { tag: 'rodando'; config: ConfiguracaoDeTempos; decorrido: number; ultimoRelogio: number }
  | { tag: 'pausado'; config: ConfiguracaoDeTempos; decorrido: number; motivo: 'usuario' | 'aba' }
  | { tag: 'concluido'; config: ConfiguracaoDeTempos }
  | { tag: 'abandonado' };

export type Acao =
  | { tipo: 'iniciar'; config: ConfiguracaoDeTempos; agora: number }
  | { tipo: 'tique'; agora: number }
  | { tipo: 'pausar'; agora: number }
  | { tipo: 'retomar'; agora: number }
  | { tipo: 'abaOculta'; agora: number }
  | { tipo: 'sair' };

/** Segundos do começo da contagem ao fim da última volta. */
function duracaoTotal(config: ConfiguracaoDeTempos): number {
  return CONTAGEM_INICIAL + duracaoDaExecucao(config);
}

/** O rodando avançado até `agora`; vira concluído ao passar do fim, sem nunca passar dele. */
function avancar(e: Extract<EstadoDoJogador, { tag: 'rodando' }>, agora: number): EstadoDoJogador {
  const decorrido = e.decorrido + Math.max(0, agora - e.ultimoRelogio) / 1000;
  if (decorrido >= duracaoTotal(e.config)) return { tag: 'concluido', config: e.config };
  return { ...e, decorrido, ultimoRelogio: agora };
}

export function reduzir(estado: EstadoDoJogador, acao: Acao): EstadoDoJogador {
  if (acao.tipo === 'sair') {
    return estado.tag === 'concluido' ? estado : { tag: 'abandonado' };
  }

  switch (estado.tag) {
    case 'pronto':
      return acao.tipo === 'iniciar'
        ? { tag: 'rodando', config: acao.config, decorrido: 0, ultimoRelogio: acao.agora }
        : estado;

    case 'rodando': {
      if (acao.tipo === 'iniciar' || acao.tipo === 'retomar') return estado;
      const avancado = avancar(estado, acao.agora);
      if (avancado.tag !== 'rodando' || acao.tipo === 'tique') return avancado;
      return {
        tag: 'pausado',
        config: avancado.config,
        decorrido: avancado.decorrido,
        motivo: acao.tipo === 'abaOculta' ? 'aba' : 'usuario',
      };
    }

    case 'pausado':
      return acao.tipo === 'retomar'
        ? { tag: 'rodando', config: estado.config, decorrido: estado.decorrido, ultimoRelogio: acao.agora }
        : estado;

    default:
      return estado;
  }
}

/** O que mostrar agora; `null` antes de começar e depois de sair. */
export function momentoAtual(estado: EstadoDoJogador): Momento | null {
  switch (estado.tag) {
    case 'rodando':
    case 'pausado':
      return momentoEm(estado.config, estado.decorrido);
    case 'concluido':
      return momentoEm(estado.config, Number.POSITIVE_INFINITY);
    default:
      return null;
  }
}
