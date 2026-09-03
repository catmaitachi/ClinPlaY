import type { ComponentType, SVGProps } from 'react';
import {
  ChartIcon,
  ClinicIcon,
  GamepadIcon,
  ShieldIcon,
  StreakIcon,
  TreatmentIcon,
  UserIcon,
} from '../../components/ui/icons';

type Icone = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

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

/** Chave do mock exibido enquanto o GIF da funcionalidade não existe. */
export type TipoMock = 'tratamento' | 'jogo' | 'sequencia' | 'painel';

export type Showcase = {
  id: string;
  etiqueta: string;
  titulo: string;
  texto: string;
  itens: string[];
  icone: Icone;
  mock: TipoMock;
  /**
   * Caminho do GIF/vídeo da funcionalidade, quando existir. Enquanto for
   * `undefined`, a moldura mostra o mock — a seção nunca fica com buraco.
   */
  midia?: string;
  /** Texto alternativo da mídia. Obrigatório junto com `midia`. */
  midiaAlt?: string;
};

/**
 * A ordem conta uma história, e é por isso que ela não é alfabética nem por
 * importância: o visitante chega, cria a conta, entende o fluxo ("como
 * funciona"), vê o que torna a plataforma diferente (o mini-jogo), então o que
 * ela entrega no dia a dia (o tratamento), o que sustenta a rotina (a sequência)
 * e, por fim, o lado de quem administra (a clínica).
 */
export const SHOWCASES: Showcase[] = [
  {
    id: 'jogo',
    etiqueta: 'Execução',
    titulo: 'Um mini-jogo em cada exercício',
    texto:
      'A parte mais difícil da fisioterapia é fazer em casa, sozinho, no décimo dia. O exercício vira jogo: o tratamento se torna uma experiência.',
    itens: [
      'Um jogo pensado para o movimento de cada exercício',
      'Feedback na hora, sem esperar a próxima consulta',
      'Avaliação de 0 a 5 e comentário ao terminar',
    ],
    icone: GamepadIcon,
    mock: 'jogo',
  },
  {
    id: 'tratamento',
    etiqueta: 'Tratamento',
    titulo: 'O plano do fisioterapeuta, inteiro, no bolso do paciente',
    texto:
      'Cada exercício chega com objetivo, séries, carga e vídeo de execução, do jeito que foi prescrito, sem papel amassado no meio do caminho.',
    itens: [
      'Séries, repetições e observações por exercício',
      'Vídeo de execução e instruções passo a passo',
      'Progresso visível para paciente e clínica',
    ],
    icone: TreatmentIcon,
    mock: 'tratamento',
  },
  {
    id: 'sequencia',
    etiqueta: 'Constância',
    titulo: 'A sequência que segura a rotina',
    texto:
      'Dias seguidos viram um número que o paciente não quer zerar. O calendário mostra o mês inteiro: o que foi feito e o que ficou para trás.',
    itens: [
      'Contagem de dias consecutivos por clínica',
      'Calendário do mês com o histórico de execuções',
      'Lembretes no horário que o paciente escolher',
    ],
    icone: StreakIcon,
    mock: 'sequencia',
  },
  {
    id: 'clinica',
    etiqueta: 'Clínica',
    titulo: 'A clínica enxerga tudo antes da consulta',
    texto:
      'Adesão, evolução e feedback de cada paciente em um painel só. A conversa começa do ponto onde o tratamento realmente está.',
    itens: [
      'Equipe, pacientes e permissões em um lugar',
      'Histórico de eventos de tudo que a equipe faz',
      'Modo seguro para esconder dado sensível em tela compartilhada',
    ],
    icone: ChartIcon,
    mock: 'painel',
  },
];

export type Passo = {
  numero: string;
  titulo: string;
  texto: string;
};

export const PASSOS: Passo[] = [
  {
    numero: '01',
    titulo: 'Vincule-se à clínica',
    texto:
      'O paciente pede vínculo e a clínica aprova. Todo tratamento nasce dentro dessa relação, nada de conta solta.',
  },
  {
    numero: '02',
    titulo: 'Receba o tratamento',
    texto:
      'O fisioterapeuta monta o plano com os exercícios, a configuração de cada um e o período. O paciente recebe na hora.',
  },
  {
    numero: '03',
    titulo: 'Jogue, avalie, evolua',
    texto:
      'O paciente executa em casa, dá nota ao que sentiu e mantém a sequência. A clínica acompanha o progresso em tempo real.',
  },
];

export type Publico = {
  id: string;
  icone: Icone;
  titulo: string;
  texto: string;
  itens: string[];
};

export const PUBLICOS: Publico[] = [
  {
    id: 'paciente',
    icone: UserIcon,
    titulo: 'Para o paciente',
    texto: 'Saber exatamente o que fazer hoje e ter vontade de fazer amanhã.',
    itens: ['Exercícios guiados com vídeo', 'Mini-jogos e sequência diária', 'Progresso do tratamento'],
  },
  {
    id: 'fisioterapeuta',
    icone: ShieldIcon,
    titulo: 'Para o fisioterapeuta',
    texto: 'Prescrever uma vez e acompanhar a execução real, dia a dia.',
    itens: ['Tratamentos e exercícios próprios', 'Feedback do paciente por execução', 'Modo seguro para dados sensíveis'],
  },
  {
    id: 'clinica',
    icone: ClinicIcon,
    titulo: 'Para a clínica',
    texto: 'Equipe, pacientes e resultados sob a mesma gestão.',
    itens: ['Aprovação de pacientes e equipe', 'Permissões por profissional', 'Histórico completo de eventos'],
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

/** Âncoras da navegação do cabeçalho. */
export const SECOES_NAV = [
  { href: '#como-funciona', rotulo: 'Como funciona' },
  { href: '#recursos', rotulo: 'Recursos' },
  { href: '#para-quem', rotulo: 'Para quem é' },
] as const;
