import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ButtonLink } from '../../ui/Button/Button';
import { LogoHorizontal } from '../../ui/Logo/LogoHorizontal';
import { CloseIcon, MenuIcon } from '../../ui/icons';
import { useSessaoExistente } from '../../../hooks/useSessaoExistente';
import { SECOES_PUBLICAS } from './secoes';
import styles from './CabecalhoPublico.module.css';

/**
 * Cabeçalho das páginas públicas (landing, privacidade, termos e a rota não
 * encontrada; spec F9): UMA PÍLULA, não uma barra.
 *
 * As âncoras apontam para seções da landing. Nela, são `#secao` puras (o
 * navegador rola e dispara `hashchange`, que troca a aba do cartão em
 * `#entrar`); fora dela viram `Link` para `/#secao`, e o `useAncoraDeChegada` da
 * landing rola até a seção na chegada.
 *
 * Marca, âncoras de seção e ações moram na mesma peça, que ocupa a largura do
 * conteúdo da página e portanto tem as pontas nas goteiras. Ela já foi três ilhas
 * separadas; uma só resolve o vão morto que sobrava entre elas, que num monitor
 * largo fazia três objetos pequenos lerem como peças perdidas em vez de um
 * cabeçalho.
 *
 * Ela só se FORMA depois do primeiro pixel de rolagem: no topo não há material
 * nenhum. E só APARECE ao rolar para cima (17/10/2026): descendo, ela recolhe
 * acima da tela, e volta com o menu aberto ou com o foco de teclado dentro dela. O menu aberto também a forma, mesmo em
 * `scrollY = 0` — um painel opaco pendurado embaixo de uma marca sem caixa parece
 * ter saído do nada; com a pílula materializada, ele desce de um cabeçalho que
 * existe.
 *
 * No mobile a navegação vira um painel. Ele fecha com Esc, com clique em
 * qualquer link e ao voltar para a largura de desktop; sem esse último caso o
 * menu ficaria aberto e invisível, prendendo o scroll da página.
 */
/** Destino de uma âncora da landing, de onde quer que o cabeçalho esteja. */
function destino(naLanding: boolean, id: string) {
  return naLanding ? { href: `#${id}` } : { to: `/#${id}` };
}

type LinkDeSecaoProps = { naLanding: boolean; id: string; className: string; onClick?: () => void; children: ReactNode };

/** Âncora pura na landing; rota do React Router fora dela, para não recarregar o app. */
function LinkDeSecao({ naLanding, id, className, onClick, children }: LinkDeSecaoProps) {
  return naLanding ? (
    <a href={`#${id}`} className={className} onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link to={`/#${id}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

export function CabecalhoPublico() {
  const [aberto, setAberto] = useState(false);
  const [rolou, setRolou] = useState(false);
  const [escondido, setEscondido] = useState(false);
  const idPainel = useId();
  /* Quem já tem sessão não deve ver "Criar conta" no topo da própria landing.
     A checagem é assíncrona e fora do caminho crítico: até ela responder,
     aparecem os botões de visitante — o caso da esmagadora maioria de quem
     chega aqui. */
  const logado = useSessaoExistente();
  const naLanding = useLocation().pathname === '/';

  useEffect(() => {
    /* `passive: true`: avisa ao navegador que o handler não vai chamar
       preventDefault, o que libera a rolagem para continuar na thread do
       compositor em vez de esperar o JavaScript. */
    let anterior = window.scrollY;
    const aoRolar = () => {
      const y = window.scrollY;
      setRolou(y > 8);
      /* Some ao descer e volta a QUALQUER subida (17/10/2026): ele só aparece
         quando a pessoa rola para cima. Perto do topo fica sempre visível, e
         uma folga de poucos pixels evita que o tremor do trackpad o faça piscar. */
      const delta = y - anterior;
      if (y < 120) setEscondido(false);
      else if (delta > 4) setEscondido(true);
      else if (delta < -4) setEscondido(false);
      if (Math.abs(delta) > 4) anterior = y;
    };
    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  useEffect(() => {
    if (!aberto) return;

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    const mq = window.matchMedia('(min-width: 860px)');
    const aoRedimensionar = () => mq.matches && setAberto(false);

    document.addEventListener('keydown', aoTeclar);
    mq.addEventListener('change', aoRedimensionar);
    /* Trava a rolagem do fundo enquanto o painel cobre a tela. */
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', aoTeclar);
      mq.removeEventListener('change', aoRedimensionar);
      document.body.style.overflow = '';
    };
  }, [aberto]);

  const formada = rolou || aberto;
  /* Com o menu aberto ele nunca some: o painel desce dele. */
  const recolhido = escondido && !aberto;

  return (
    <header className={[styles.header, recolhido && styles.recolhido].filter(Boolean).join(' ')}>
      <div className={styles.barra}>
        {/* A pílula. Uma só, e é ela que carrega o material: os filhos abaixo são
            só posição dentro dela. */}
        <div className={[styles.pilula, formada && styles.formada].filter(Boolean).join(' ')}>
          <Link to="/" className={styles.marca} aria-label="ClinPlaY, início">
            <LogoHorizontal height={36} />
          </Link>

          <nav className={styles.navDesktop} aria-label={naLanding ? 'Seções da página' : 'Seções da apresentação'}>
            {SECOES_PUBLICAS.map((secao) => (
              <LinkDeSecao key={secao.id} naLanding={naLanding} id={secao.id} className={styles.link}>
                {secao.rotulo}
              </LinkDeSecao>
            ))}
          </nav>

          <div className={styles.acoes}>
            {logado ? (
              <ButtonLink to="/dashboard" variant="primary" size="sm" inline>
                Ir para o painel
              </ButtonLink>
            ) : (
              <>
                {/* Âncoras, não rotas: o formulário está na própria página. */}
                {/* Tecla sozinha: ao lado dela, link, nunca outra caixa. */}
                <ButtonLink {...destino(naLanding, 'entrar')} variant="link" size="sm" inline>
                  Entrar
                </ButtonLink>
                <ButtonLink {...destino(naLanding, 'comecar')} variant="primary" size="sm" inline>
                  Criar conta
                </ButtonLink>
              </>
            )}
          </div>

          <button
            type="button"
            className={styles.botaoMenu}
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            aria-controls={idPainel}
            aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          >
            {aberto ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {/* Sempre no DOM (só escondido): montar e desmontar mataria a transição e
          faria o leitor de tela anunciar a região aparecendo do nada. A caixa de
          fora existe só para dar ao painel a mesma goteira da barra. */}
      <div className={styles.painelCaixa}>
        <div id={idPainel} className={styles.painel} hidden={!aberto}>
          <nav aria-label={naLanding ? 'Seções da página (menu)' : 'Seções da apresentação (menu)'}>
            {SECOES_PUBLICAS.map((secao) => (
              <LinkDeSecao
                key={secao.id}
                naLanding={naLanding}
                id={secao.id}
                className={styles.linkPainel}
                onClick={() => setAberto(false)}
              >
                {secao.rotulo}
              </LinkDeSecao>
            ))}
          </nav>

          <div className={styles.acoesPainel}>
            {logado ? (
              <ButtonLink to="/dashboard" variant="primary" onClick={() => setAberto(false)}>
                Ir para o painel
              </ButtonLink>
            ) : (
              <>
                <ButtonLink {...destino(naLanding, 'entrar')} variant="link" onClick={() => setAberto(false)}>
                  Entrar
                </ButtonLink>
                <ButtonLink {...destino(naLanding, 'comecar')} variant="primary" onClick={() => setAberto(false)}>
                  Criar conta
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
