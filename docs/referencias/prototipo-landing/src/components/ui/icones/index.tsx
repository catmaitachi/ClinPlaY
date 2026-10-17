type IconeProps = { tamanho?: number; className?: string };

/** O triângulo da marca (spec/marca/README.md), recortado rente à forma. */
export function Tocar({ tamanho = 20, className }: IconeProps) {
  return (
    <svg
      className={className}
      width={(tamanho * 169) / 286}
      height={tamanho}
      viewBox="0 113 169 286"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z"
      />
    </svg>
  );
}

/* Os demais ícones têm um traço só: 2,5 de espessura, pontas redondas, caixa de 24. */
function Traco({ tamanho = 24, className, children }: IconeProps & { children: React.ReactNode }) {
  return (
    <svg
      className={className}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function Pausar(props: IconeProps) {
  return (
    <Traco {...props}>
      <path d="M8.5 5.5v13M15.5 5.5v13" />
    </Traco>
  );
}

export function Recomecar(props: IconeProps) {
  return (
    <Traco {...props}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" />
      <path d="M4.5 4.5v4h4" />
    </Traco>
  );
}

export function Mais(props: IconeProps) {
  return (
    <Traco {...props}>
      <path d="M12 6v12M6 12h12" />
    </Traco>
  );
}

export function Menos(props: IconeProps) {
  return (
    <Traco {...props}>
      <path d="M6 12h12" />
    </Traco>
  );
}
