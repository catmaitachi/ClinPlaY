import { useSyncExternalStore } from 'react';
import type { Tema } from '../features/auth/types';

/**
 * Chave do cache de pintura. **Ela está DUPLICADA no script inline do `index.html`**, e a
 * duplicação é inevitável: aquele script roda antes de existir qualquer módulo, que é a
 * única forma de o primeiro quadro já sair na cor certa. Ao renomear aqui, renomeie lá —
 * o sintoma de esquecer é o tema voltar a piscar branco, sem erro nenhum aparecer.
 */
export const CHAVE_TEMA = 'clinplay:tema';

/**
 * Desligado por ora (17/10/2026): o produto pinta sempre o claro, seja qual for a escolha
 * guardada ou o modo do sistema. A escolha continua sendo lida e salva, então religar é
 * trocar isto para `true` aqui E no script inline do `index.html`, que tem a mesma chave.
 */
export const TEMA_ESCURO_LIGADO = false;

const ESCOLHAS: readonly Tema[] = ['SISTEMA', 'CLARO', 'ESCURO'];

/** Cor de fundo por tema, para a barra do navegador no mobile acompanhar a página. */
const COR_DA_BARRA: Record<'claro' | 'escuro', string> = {
  claro: '#eef3f4',
  escuro: '#212b36',
};

function consultaDoSistema(): MediaQueryList {
  return window.matchMedia('(prefers-color-scheme: dark)');
}

/**
 * A escolha guardada no navegador.
 *
 * **É CACHE DE PINTURA, não fonte da verdade.** Quem manda é o servidor, e quando o
 * perfil chega ele corrige isto. O cache existe só para o primeiro quadro sair certo em
 * vez de piscar branco, e para o visitante sem conta ter tema na landing.
 */
export function temaGuardado(): Tema {
  try {
    const guardado = localStorage.getItem(CHAVE_TEMA) as Tema | null;
    return guardado && ESCOLHAS.includes(guardado) ? guardado : 'SISTEMA';
  } catch {
    /* `localStorage` lança em aba anônima de alguns navegadores e com cookies de
       terceiros bloqueados num iframe. Sem tema guardado o sistema decide, que é
       exatamente o padrão — não há por que derrubar a aplicação por causa disto. */
    return 'SISTEMA';
  }
}

/** Traduz a escolha em cor concreta. É a mesma regra que o script do `index.html` aplica. */
function resolver(escolha: Tema): 'claro' | 'escuro' {
  if (!TEMA_ESCURO_LIGADO) return 'claro';
  if (escolha === 'SISTEMA') return consultaDoSistema().matches ? 'escuro' : 'claro';
  return escolha === 'ESCURO' ? 'escuro' : 'claro';
}

/* Quem desenha em CANVAS não enxerga token de CSS, e é só para eles que este
   aviso existe. O CSS resolve `var(--cp-*)` sozinho a cada troca de tema; um
   shader WebGL recebe número, uma vez, e precisa ser avisado. Ver `useTemaAtivo`. */
const inscritos = new Set<() => void>();
let temaPintado: 'claro' | 'escuro' = 'claro';

function pintar(escolha: Tema) {
  const tema = resolver(escolha);
  document.documentElement.dataset.tema = tema;

  const barra = document.querySelector('meta[name="theme-color"]');
  if (barra) barra.setAttribute('content', COR_DA_BARRA[tema]);

  if (tema !== temaPintado) {
    temaPintado = tema;
    inscritos.forEach((avisar) => avisar());
  }
}

/**
 * O tema JÁ RESOLVIDO (`claro` ou `escuro`), para quem não consegue ler um token.
 *
 * **Não use isto para escolher cor em componente.** Cor sai de token, e é o CSS que
 * resolve `var(--cp-*)` a cada troca de tema sem ninguém renderizar de novo — esse é o
 * ponto inteiro da fronteira de camadas do `theme.css`. Este hook existe para o caso em
 * que a fronteira não alcança: o shader da lava lamp recebe as cores como uniformes
 * numéricos, uma vez, e nenhum `var()` chega até lá.
 *
 * Ele lê o estado do módulo, e não o atributo do DOM, porque o atributo tem um
 * escritor só e ele mora aqui.
 */
export function useTemaAtivo(): 'claro' | 'escuro' {
  return useSyncExternalStore(
    (avisar) => {
      inscritos.add(avisar);
      return () => inscritos.delete(avisar);
    },
    () => temaPintado,
    /* No servidor não há documento nem sistema operacional a consultar. O projeto não
       renderiza no servidor hoje, mas devolver o claro é a resposta certa se um dia
       renderizar: é o que o script inline pinta antes de saber qualquer coisa. */
    () => 'claro',
  );
}

/* A escolha corrente mora no MÓDULO, e não em estado do React, porque ela é um fato
   sobre o documento inteiro e não sobre uma árvore: a landing vive fora do
   `AuthProvider`, o perfil vive dentro, e os dois pintam a mesma raiz. Um estado por
   árvore daria dois donos para um atributo só. */
let escolhaAtual: Tema = 'SISTEMA';
let observando = false;

/**
 * Troca o tema e o guarda. Chamado de dois lugares, e a ordem entre eles é a que resolve
 * o conflito: o `iniciarTema` põe o que o navegador lembrava, e o `AplicarPreferencias`
 * põe por cima o que o servidor respondeu assim que o perfil chega. **O servidor vence
 * sempre**, e é ele que corrige o cache quando os dois divergem — o que acontece toda vez
 * que a pessoa troca o tema em outro aparelho.
 */
export function definirTema(escolha: Tema) {
  escolhaAtual = escolha;
  pintar(escolha);

  try {
    localStorage.setItem(CHAVE_TEMA, escolha);
  } catch {
    /* Sem cache, o próximo carregamento pisca uma vez. É degradação aceitável. */
  }
}

/**
 * Liga o tema no arranque, e passa a ouvir o sistema operacional.
 *
 * O ouvinte é necessário e não é luxo: com a escolha em `SISTEMA`, alguém que troque o
 * modo do aparelho (ou que use um agendamento automático ao anoitecer) precisa ver esta
 * aba acompanhar. Sem ele, a página só obedeceria ao sistema até o momento do
 * carregamento.
 *
 * Ele fica ATIVO o tempo todo, e é o `escolhaAtual` que decide se o evento importa. Um
 * `addEventListener`/`removeEventListener` a cada troca de escolha seria mais código para
 * economizar um ouvinte — e ouvinte de media query não custa quadro nenhum.
 *
 * Chamado uma vez, do `main.tsx`, FORA de toda árvore do React: o tema vale para a
 * landing pública tanto quanto para o painel, e um hook dentro do `AuthProvider` deixaria
 * metade do produto sem cor.
 */
export function iniciarTema() {
  definirTema(temaGuardado());

  if (observando) return;
  observando = true;

  consultaDoSistema().addEventListener('change', () => {
    if (escolhaAtual === 'SISTEMA') pintar(escolhaAtual);
  });
}
