import { SHOWCASES } from '../../content';
import { Audiences } from '../../components/Audiences';
import { AuthSection } from '../../components/AuthSection';
import { FinalCTA } from '../../components/FinalCTA';
import { Hero } from '../../components/Hero';
import { LandingFooter } from '../../components/LandingFooter';
import { LandingHeader } from '../../components/LandingHeader';
import { Showcase } from '../../components/Showcase';
import { Steps } from '../../components/Steps';
import { useAncoraDeChegada } from '../../hooks/useAncoraDeChegada';
import styles from './LandingPage.module.css';

/**
 * Tela de apresentação da ClinPlaY — a rota pública `/`.
 *
 * Ordem das seções: promessa (hero), cadastro e login, como funciona, o que a
 * plataforma faz (showcases), para quem é, chamada final. O formulário vem logo
 * na segunda seção: quem se convenceu no título não precisa ir para outra
 * página para começar, e quem ainda não se convenceu continua rolando.
 *
 * O primeiro elemento focável da página é o link de pular para o conteúdo: sem
 * ele, quem navega por teclado atravessa o cabeçalho inteiro a cada visita.
 */
export function LandingPage() {
  /* Chegar em `/#entrar` tem de PARAR em `#entrar`. Ver o hook: nem a carga
     direta nem a navegação do React Router rolam a página sozinhas. */
  useAncoraDeChegada();

  return (
    <div className={styles.pagina}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <LandingHeader />

      <main id="conteudo" className={styles.conteudo} aria-label="Conteúdo principal">
        <Hero />
        <AuthSection />
        <Steps />

        <section id="recursos" className={styles.recursos} aria-labelledby="recursos-titulo">
          <div className={styles.recursosCabecalho}>
            <h2 id="recursos-titulo" className={styles.recursosTitulo}>
              O que acontece entre uma consulta e a próxima
            </h2>
            <p className={styles.recursosTexto}>
              É nesse intervalo que o tratamento se ganha ou se perde. A ClinPlaY vive nele.
            </p>
          </div>

          {SHOWCASES.map((dados, i) => (
            <Showcase key={dados.id} dados={dados} indice={i} />
          ))}
        </section>

        <Audiences />
        <FinalCTA />
      </main>

      <LandingFooter />
    </div>
  );
}
