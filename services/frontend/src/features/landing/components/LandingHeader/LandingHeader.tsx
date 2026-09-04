import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { CloseIcon, MenuIcon } from '../../../../components/ui/icons';
import { useSessaoExistente } from '../../hooks/useSessaoExistente';
import { SECOES_NAV } from '../../content';
import styles from './LandingHeader.module.css';

/**
 * Cabeçalho da tela de apresentação: TRÊS ILHAS, não uma barra.
 *
 * A marca, as âncoras de seção e as ações moram em pílulas separadas, flutuando
 * sobre a página. Elas só se FORMAM depois do primeiro pixel de rolagem: no topo
 * não há material nenhum e a lava lamp aparece inteira, como antes.
 *
 * O menu aberto também as forma, mesmo em `scrollY = 0`. Um painel opaco pendurado
 * embaixo de uma marca sem caixa parece ter saído do nada; com as ilhas
 * materializadas, ele desce de um cabeçalho que existe.
 *
 * No mobile a navegação vira um painel. Ele fecha com Esc, com clique em
 * qualquer link e ao voltar para a largura de desktop; sem esse último caso o
 * menu ficaria aberto e invisível, prendendo o scroll da página.
 */
export function LandingHeader() {
  const [aberto, setAberto] = useState(false);
  const [rolou, setRolou] = useState(false);
  const idPainel = useId();
  /* Quem já tem sessão não deve ver "Criar conta" no topo da própria landing.
     A checagem é assíncrona e fora do caminho crítico: até ela responder,
     aparecem os botões de visitante — o caso da esmagadora maioria de quem
     chega aqui. */
  const logado = useSessaoExistente();

  useEffect(() => {
    /* `passive: true`: avisa ao navegador que o handler não vai chamar
       preventDefault, o que libera a rolagem para continuar na thread do
       compositor em vez de esperar o JavaScript. */
    const aoRolar = () => setRolou(window.scrollY > 8);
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
  const pilula = [styles.pilula, formada && styles.formada].filter(Boolean).join(' ');

  return (
    <header className={styles.header}>
      <div className={styles.barra}>
        <Link
          to="/"
          className={`${pilula} ${styles.marca}`}
          aria-label="ClinPlaY, início"
        >
          <LogoHorizontal height={36} />
        </Link>

        <nav className={`${pilula} ${styles.navDesktop}`} aria-label="Seções da página">
          {SECOES_NAV.map((secao) => (
            <a key={secao.href} href={secao.href} className={styles.link}>
              {secao.rotulo}
            </a>
          ))}
        </nav>

        <div className={`${pilula} ${styles.acoes}`}>
          {logado ? (
            <ButtonLink to="/dashboard" variant="primary" size="sm" inline>
              Ir para o painel
            </ButtonLink>
          ) : (
            <>
              {/* Âncoras, não rotas: o formulário está na própria página. */}
              <ButtonLink href="#entrar" variant="ghost" size="sm" inline className={styles.entrar}>
                Entrar
              </ButtonLink>
              <ButtonLink href="#comecar" variant="primary" size="sm" inline>
                Criar conta
              </ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          className={`${pilula} ${styles.botaoMenu}`}
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls={idPainel}
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
        >
          {aberto ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </div>

      {/* Sempre no DOM (só escondido): montar e desmontar mataria a transição e
          faria o leitor de tela anunciar a região aparecendo do nada. */}
      <div id={idPainel} className={styles.painel} hidden={!aberto}>
        <nav aria-label="Seções da página (menu)">
          {SECOES_NAV.map((secao) => (
            <a
              key={secao.href}
              href={secao.href}
              className={styles.linkPainel}
              onClick={() => setAberto(false)}
            >
              {secao.rotulo}
            </a>
          ))}
        </nav>

        <div className={styles.acoesPainel}>
          {logado ? (
            <ButtonLink to="/dashboard" variant="primary" onClick={() => setAberto(false)}>
              Ir para o painel
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="#entrar" variant="neu" onClick={() => setAberto(false)}>
                Entrar
              </ButtonLink>
              <ButtonLink href="#comecar" variant="primary" onClick={() => setAberto(false)}>
                Criar conta
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
