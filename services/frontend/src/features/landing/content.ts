import type { NomeSimbolo } from '../../components/ui/Simbolo/Simbolo';


/**
 * Conteúdo da tela de apresentação.
 *
 * Texto e mídia moram aqui, fora dos componentes, por três motivos práticos:
 * revisar a copy não exige abrir JSX; trocar um GIF é mudar uma linha; e quando
 * a landing precisar de i18n ou de vir de CMS, o ponto de troca já existe.
 *
 * Nenhum número de resultado ("87% de adesão", "10 mil pacientes") aparece na
 * página. O produto ainda não tem essa medição, e métrica inventada em landing
 * de saúde é o tipo de coisa que destrói confiança quando o cliente pergunta a
 * origem. Quando houver dado real, ele entra aqui.
 */

/**
 * A promessa da primeira dobra. Desde 21/10/2026 o ClinPlaY se apresenta como o
 * CRM da clínica de fisioterapia (`spec/00-sistema.md` §1), e o título diz isso
 * com essas palavras; o exercício em casa como jogo, que é o que nenhum outro CRM
 * tem, vem logo abaixo. `destaque` é o trecho que não quebra linha.
 */
export const HERO = {
  titulo: { antes: 'O ', destaque: 'CRM', depois: ' da clínica de fisioterapia.' },
  subtitulo:
    'Agenda, pacientes e tratamentos no mesmo lugar. O paciente faz o exercício em casa, jogando, e a clínica vê cada execução sem esperar a próxima consulta.',
};

/** Chave do mock exibido enquanto o GIF da funcionalidade não existe. */
export type TipoMock = 'tratamento' | 'painel';

/**
 * A tela do notebook no hero. Enquanto `video` for `undefined`, ela mostra o
 * mock do painel de gestão; com ele, o vídeo toca dentro da tela, mudo e em
 * laço, só enquanto aparece (ver `VideoTela`).
 *
 * Para trocar: o arquivo em `public/midia/` e o caminho aqui (`/midia/...`).
 * MP4 em H.264, 16:10 (a tela não corta, mas `cover` recortaria outra
 * proporção), mudo, de 6 a 12 s fechando o laço sem salto, até ~2 MB. O
 * `poster` é o primeiro quadro em WEBP: segura a tela enquanto o vídeo carrega e
 * é o quadro parado de quem pede menos movimento.
 */
export const HERO_MIDIA: { video?: string; poster?: string; descricao: string } = {
  video: undefined,
  poster: undefined,
  descricao:
    'O painel de gestão da clínica em uso: a lista de pacientes, um pedido de vínculo sendo aprovado e os eventos chegando ao vivo.',
};

/**
 * Item de lista com o seu ícone Material (ver `Simbolo`). UMA linha, até ~30
 * caracteres: é o que cabe ao lado do ícone na coluna do celular de 375px, e
 * item que quebra em duas linhas deixa de ser lido como lista (17/10/2026).
 */
export type Item = { icone: NomeSimbolo; texto: string };

export type Showcase = {
  /** Também é a âncora da seção no cabeçalho (`#profissional`, `#paciente`). */
  id: string;
  icone: NomeSimbolo;
  titulo: string;
  texto: string;
  itens: Item[];
  /**
   * A tela da vitrine: um mock num aparelho, o mini-jogo jogável, ou `detalhes`,
   * três cartões do app flutuando sem aparelho (a do profissional, desde
   * 17/10/2026). Sem ela, a vitrine é só texto (a do paciente).
   */
  mock?: TipoMock | 'jogo' | 'detalhes';
  /**
   * Composição do bloco. `lado`: texto e tela lado a lado, alternando; `centro`:
   * texto centralizado em cima e a tela larga embaixo. Vizinhos não repetem.
   */
  arranjo: 'lado' | 'centro';
  /** O bloco está sobre a faixa verde escura da landing: texto claro. */
  campo?: 'escuro';
  /**
   * Caminho do GIF/vídeo da funcionalidade, quando existir. Enquanto for
   * `undefined`, a moldura mostra o mock — a seção nunca fica com buraco.
   */
  midia?: string;
  /** Texto alternativo da mídia. Obrigatório junto com `midia`. */
  midiaAlt?: string;
};

/**
 * A landing fala com a CLÍNICA (17/10/2026), e a ordem segue quem age no
 * tratamento: o hero mostra o painel de gestão, "Como funciona" é o trabalho da
 * clínica (`PASSOS`), e as duas vitrines abaixo são o profissional e o paciente,
 * nessa ordem. O paciente fecha porque é ali que o produto se joga.
 */
export const SHOWCASES: Showcase[] = [
  {
    id: 'profissional',
    icone: 'physical_therapy',
    titulo: 'Prescreva uma vez e acompanhe cada execução',
    texto:
      'Cada exercício leva objetivo e vídeo de execução. O retorno do paciente chega a cada sessão.',
    itens: [
      { icone: 'format_list_numbered', texto: 'Séries, carga e observações' },
      { icone: 'reviews', texto: 'Nota e comentário por execução' },
      { icone: 'visibility_off', texto: 'Modo seguro para dado sensível' },
    ],
    mock: 'detalhes',
    arranjo: 'lado',
    campo: 'escuro',
  },
  {
    id: 'paciente',
    icone: 'sports_esports',
    titulo: 'Para o paciente, o exercício vira jogo',
    texto:
      'O difícil é fazer o exercício em casa, sozinho, no décimo dia. Por isso cada um vira um mini-jogo.',
    itens: [
      { icone: 'local_fire_department', texto: 'Sequência de dias seguidos' },
      { icone: 'link', texto: 'Entra pelo link que você envia' },
    ],
    arranjo: 'centro',
    campo: 'escuro',
  },
];

export type Passo = {
  numero: string;
  icone: NomeSimbolo;
  titulo: string;
  texto: string;
};

/** O trabalho da clínica, na ordem em que ele acontece. */
export const PASSOS: Passo[] = [
  {
    numero: '1',
    icone: 'groups',
    titulo: 'Monte a equipe',
    texto: 'Aprove fisioterapeutas e pacientes, e defina o que cada um pode ver.',
  },
  {
    numero: '2',
    icone: 'calendar_month',
    titulo: 'Organize a agenda',
    texto: 'Marque consulta até para quem ainda não tem cadastro. Quem tem conta confirma a presença na ClinPlaY.',
  },
  {
    numero: '3',
    icone: 'history',
    titulo: 'Acompanhe pelo histórico',
    texto: 'Cada prescrição e execução fica registrada, e a consulta seguinte começa de onde o tratamento está.',
  },
];

/**
 * Contatos do rodapé.
 *
 * ATENÇÃO: são valores de trabalho, não os canais oficiais. Antes de publicar,
 * troque por endereços que alguém realmente atende: contato de rodapé que cai no
 * vazio é pior do que rodapé sem contato, principalmente num produto de saúde.
 */
export const CONTATOS = [
  { rotulo: 'contato@clinplay.com.br', href: 'mailto:contato@clinplay.com.br', tipo: 'email' },
  { rotulo: 'suporte@clinplay.com.br', href: 'mailto:suporte@clinplay.com.br', tipo: 'suporte' },
  { rotulo: '(11) 90000-0000', href: 'tel:+5511900000000', tipo: 'telefone' },
] as const;

/* As âncoras do cabeçalho moram com ele: `components/layout/CabecalhoPublico/secoes.ts`. */
