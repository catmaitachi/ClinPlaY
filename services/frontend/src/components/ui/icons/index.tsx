import type { ReactNode, SVGProps } from 'react';

/**
 * Conjunto de ícones da ClinPlay (line icons, stroke = currentColor).
 * Extraídos 1:1 do design Neo-Brutalism. A cor vem do `color` do container.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 18, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export const UserIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Base>
);

/* Sol e lua: as duas metades do seletor de tema. O sol é o mesmo traço dos
   demais (círculo mais raios); a lua é UM caminho crescente, e não um círculo com
   outro recortado por cima, porque o recorte por sobreposição precisa de fundo
   opaco e este ícone é desenhado sobre superfície translúcida. */
export const SunIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Base>
);

export const MoonIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" />
  </Base>
);

export const IdCardIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <circle cx="8" cy="11" r="2" />
    <path d="M5 17c0-1.7 1.3-2.7 3-2.7s3 1 3 2.7" />
    <line x1="14" y1="10" x2="18" y2="10" />
    <line x1="14" y1="14" x2="17" y2="14" />
  </Base>
);

export const CalendarIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </Base>
);

export const MailIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 6-10 7L2 6" />
  </Base>
);

export const PhoneIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="6" y="2" width="12" height="20" rx="3" />
    <line x1="10" y1="5" x2="14" y2="5" />
    <line x1="11" y1="18.5" x2="13" y2="18.5" />
  </Base>
);

export const LockIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Base>
);

export const EyeIcon = (p: IconProps) => (
  <Base strokeWidth={2} {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Base>
);

export const EyeOffIcon = (p: IconProps) => (
  <Base strokeWidth={2} {...p}>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <path d="M1 1l22 22" />
    <path d="M6.61 6.61A18.5 18.5 0 0 0 2 12s3.5 8 10 8a9.12 9.12 0 0 0 5.39-1.61" />
  </Base>
);

export const BadgeIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <circle cx="12" cy="10" r="2.5" />
    <path d="M8 17c0-2 1.8-3 4-3s4 1 4 3" />
  </Base>
);

export const SpecialtyIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 3v5a4 4 0 0 0 8 0V3" />
    <path d="M8.5 15a5.5 5.5 0 0 0 11 0v-1.5" />
    <circle cx="19.5" cy="10.5" r="2" />
  </Base>
);

export const CouncilIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 21h18" />
    <path d="M5 21V7l7-4 7 4v14" />
    <path d="M10 21v-5h4v5" />
  </Base>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="m6 9 6 6 6-6" />
  </Base>
);

export const CameraIcon = (p: IconProps) => (
  <Base strokeWidth={1.7} {...p}>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </Base>
);

/** Triângulo "play" da marca (viewBox próprio). */
export const PlayMark = ({ size = 24, ...props }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 256 512"
    fill="currentColor"
    {...props}
  >
    <path d="M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z" />
  </svg>
);

/* ================= Ícones da landing =================
   Mesmo traço e mesmo viewBox dos anteriores: o conjunto precisa parecer
   desenhado pela mesma mão, senão a página inteira perde acabamento. */

/** Prancheta de tratamento prescrito. */
export const TreatmentIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M9 3h6a1 1 0 0 1 1 1v2H8V4a1 1 0 0 1 1-1z" />
    <path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
    <path d="M8 12h8M8 16h5" />
  </Base>
);

/** Controle de videogame — os mini-jogos dos exercícios. */
export const GamepadIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 11h4M8 9v4M15.5 12h.01M18 10h.01" />
    <path d="M17.32 5H6.68a4 4 0 0 0-3.94 3.33l-1.2 7A3 3 0 0 0 4.5 19c1.2 0 1.9-.7 2.6-1.5L8.5 16h7l1.4 1.5c.7.8 1.4 1.5 2.6 1.5a3 3 0 0 0 2.96-3.67l-1.2-7A4 4 0 0 0 17.32 5z" />
  </Base>
);

/**
 * Chama da sequência de dias consecutivos.
 *
 * Única exceção do conjunto: as demais são line icons (`fill="none"`,
 * `stroke=currentColor`, viewBox 24×24, via `Base`); esta é o SVG pronto que
 * foi pedido para usar tal como está, e não redesenhar em traço. Por isso vem
 * fora do `Base` — o preenchimento é a própria forma, não teria contorno para
 * mostrar — com viewBox 16×16 (a grade em que o path foi desenhado) e só a cor
 * fixa trocada por `currentColor`, para herdar `--cp-accent-deep` como as
 * outras.
 */
export const StreakIcon = ({ size = 18, ...props }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" {...props}>
    <path d="M9.32 15.653a.812.812 0 0 1-.086-.855c.176-.342.245-.733.2-1.118a2.106 2.106 0 0 0-.267-.779 2.027 2.027 0 0 0-.541-.606 3.96 3.96 0 0 1-1.481-2.282c-1.708 2.239-1.053 3.51-.235 4.63a.748.748 0 0 1-.014.901.87.87 0 0 1-.394.283.838.838 0 0 1-.478.023c-1.105-.27-2.145-.784-2.85-1.603a4.686 4.686 0 0 1-.906-1.555 4.811 4.811 0 0 1-.263-1.797s-.133-2.463 2.837-4.876c0 0 3.51-2.978 2.292-5.18a.621.621 0 0 1 .112-.653.558.558 0 0 1 .623-.147l.146.058a7.63 7.63 0 0 1 2.96 3.5c.58 1.413.576 3.06.184 4.527.325-.292.596-.641.801-1.033l.029-.064c.198-.477.821-.325 1.055-.013.086.137 2.292 3.343 1.107 6.048a5.516 5.516 0 0 1-1.84 2.027 6.127 6.127 0 0 1-2.138.893.834.834 0 0 1-.472-.038.867.867 0 0 1-.381-.29zM7.554 7.892a.422.422 0 0 1 .55.146c.04.059.066.126.075.198l.045.349c.02.511.014 1.045.213 1.536.206.504.526.95.932 1.298a3.06 3.06 0 0 1 1.16 1.422c.22.564.25 1.19.084 1.773a4.123 4.123 0 0 0 1.39-.757l.103-.084c.336-.277.613-.623.813-1.017.201-.393.322-.825.354-1.269.065-1.025-.284-2.054-.827-2.972-.248.36-.59.639-.985.804-.247.105-.509.17-.776.19a.792.792 0 0 1-.439-.1.832.832 0 0 1-.321-.328.825.825 0 0 1-.035-.729c.412-.972.54-2.05.365-3.097a5.874 5.874 0 0 0-1.642-3.16c-.156 2.205-2.417 4.258-2.881 4.7a3.537 3.537 0 0 1-.224.194c-2.426 1.965-2.26 3.755-2.26 3.834a3.678 3.678 0 0 0 .459 2.043c.365.645.89 1.177 1.52 1.54C4.5 12.808 4.5 10.89 7.183 8.14l.372-.25z" />
  </svg>
);

/** Barras de progresso / estatísticas da clínica. */
export const ChartIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 3v16a2 2 0 0 0 2 2h16" />
    <path d="M8 16v-5M13 16V8M18 16v-3" />
  </Base>
);

/** Prédio da clínica. */
export const ClinicIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 21V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15" />
    <path d="M16 10h2a2 2 0 0 1 2 2v9M2 21h20" />
    <path d="M10 7v4M8 9h4M8 14h4M8 17.5h4" />
  </Base>
);

/** Escudo do modo seguro / privacidade. */
export const ShieldIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.5-4.4-1.1-7.5-4.9-7.5-9.5V6z" />
    <path d="m9 12 2 2 4-4" />
  </Base>
);

/** Sino de notificações. */
export const BellIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 7h18s-3-1-3-7" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Base>
);

/** Check em círculo — item concluído. */
export const CheckCircleIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12.2 2.4 2.4 4.6-4.9" />
  </Base>
);

/** Seta para a direita — avanço, CTA. */
export const ArrowRightIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Base>
);

/** Lápis — editar. */
export const PencilIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Base>
);

/**
 * Seta para a esquerda — voltar.
 *
 * Existe como ícone próprio em vez de um `rotate(180deg)` no da direita: um
 * `transform` no SVG entra em conflito com qualquer transição que a peça
 * hospedeira já aplique (a tecla 3D usa `translateY`), e o giro se soma ao
 * movimento em vez de ficar parado.
 */
export const ArrowLeftIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M20 12H5M11 18l-6-6 6-6" />
  </Base>
);

/** Lupa. Busca em lista, e nada mais: não serve de botão de "ir". */
export const SearchIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.6-3.6" />
  </Base>
);

/** Vários usuários — a base de contas, não uma pessoa. */
export const UsersIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="3.2" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Base>
);

/** Cupom: o bilhete com o entalhe nas laterais, que é o que o diferencia de um cartão. */
export const TicketIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 9V7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a2.5 2.5 0 0 0 0-5z" />
    <path d="M13 7v1M13 11.5v1M13 16v1" />
  </Base>
);

/**
 * Sair da sessão: uma porta e a seta indo para FORA dela.
 *
 * A seta aponta para a direita, e não para a esquerda como a de voltar: sair é
 * atravessar uma saída, não desfazer um passo. Trocar o sentido faria o ícone
 * dizer "entrar", que é a ação oposta.
 */
export const LogoutIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M15 4h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2" />
    <path d="M10 17l5-5-5-5" />
    <path d="M15 12H3" />
  </Base>
);

/** Brilho — destaque, novidade. */
export const SparkIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
    <path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
  </Base>
);

/** Menu (hambúrguer) do cabeçalho no mobile. */
export const MenuIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Base>
);

/** Fechar. */
export const CloseIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);

/** Triângulo de atenção: erro e alerta. */
export const AlertIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M10.3 3.8 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4M12 17h.01" />
  </Base>
);

/** Envelope aberto: mensagem já enviada. */
export const MailSentIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 9.5 12 3l9 6.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="m3 9.5 9 6.5 9-6.5" />
  </Base>
);

/** Relógio: espera e contagem regressiva. */
export const ClockIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Base>
);
