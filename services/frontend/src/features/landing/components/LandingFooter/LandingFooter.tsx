import { Link } from 'react-router-dom';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { MailIcon, PhoneIcon } from '../../../../components/ui/icons';
import { CONTATOS, SECOES_NAV } from '../../content';
import styles from './LandingFooter.module.css';

/**
 * Rodapé da tela de apresentação.
 *
 * Peça FLAT do começo ao fim: é informação de encerramento, e relevo aqui
 * competiria com a chamada final logo acima — que é o que precisa ser clicado.
 */
export function LandingFooter() {
  return (
    <footer className={styles.rodape}>
      <div className={styles.conteudo}>
        <div className={styles.marca}>
          <LogoHorizontal height={34} />
          <p className={styles.assinatura}>
            Reabilitação acompanhada de perto, do consultório à sala de casa.
          </p>
        </div>

        <nav className={styles.colunas} aria-label="Rodapé">
          <div className={styles.coluna}>
            <h2 className={styles.colunaTitulo}>Plataforma</h2>
            {SECOES_NAV.map((secao) => (
              <a key={secao.href} href={secao.href} className={styles.link}>
                {secao.rotulo}
              </a>
            ))}
          </div>

          <div className={styles.coluna}>
            <h2 className={styles.colunaTitulo}>Contato</h2>
            {CONTATOS.map((contato) => (
              <a key={contato.href} href={contato.href} className={styles.linkContato}>
                {contato.tipo === 'telefone' ? (
                  <PhoneIcon size={16} aria-hidden="true" />
                ) : (
                  <MailIcon size={16} aria-hidden="true" />
                )}
                {contato.rotulo}
              </a>
            ))}
          </div>

          <div className={styles.coluna}>
            <h2 className={styles.colunaTitulo}>Conta</h2>
            {/* Entrar e criar conta acontecem na própria página; só a
                recuperação de senha ainda mora numa rota própria. */}
            <a href="#entrar" className={styles.link}>
              Entrar
            </a>
            <a href="#comecar" className={styles.link}>
              Criar conta
            </a>
            <Link to="/esqueci-senha" className={styles.link}>
              Recuperar senha
            </Link>
          </div>
        </nav>
      </div>

      <div className={styles.base}>
        <p>© {new Date().getFullYear()} ClinPlaY</p>

        {/* Privacidade e termos são LINK DE VERDADE, não `href="#"`: num produto
            que trata dado de saúde, a ausência deles é jurídica antes de ser de
            design, e um link morto no lugar seria pior que a ausência. */}
        <nav className={styles.legal} aria-label="Documentos">
          <Link to="/privacidade" className={styles.link}>
            Privacidade
          </Link>
          <Link to="/termos" className={styles.link}>
            Termos de uso
          </Link>
        </nav>

        <p>Feito para quem trata e para quem se trata.</p>
      </div>
    </footer>
  );
}
