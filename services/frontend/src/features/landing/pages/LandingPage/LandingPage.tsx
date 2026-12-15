import { SHOWCASES } from '../../content';
import { AuthSection } from '../../components/AuthSection/AuthSection';
import { CompartilharPaciente } from '../../components/CompartilharPaciente/CompartilharPaciente';
import { Hero } from '../../components/Hero/Hero';
import { Showcase } from '../../components/Showcase/Showcase';
import { Steps } from '../../components/Steps/Steps';
import { CabecalhoPublico } from '../../../../components/layout/CabecalhoPublico/CabecalhoPublico';
import { RodapePublico } from '../../../../components/layout/RodapePublico/RodapePublico';
import { useAncoraDeChegada } from '../../../../hooks/useAncoraDeChegada';
import { useCenas } from '../../../../hooks/useCenas';
import styles from './LandingPage.module.css';

/**
 * Tela de apresentação da ClinPlaY — a rota pública `/`.
 *
 * A página fala com a CLÍNICA (17/10/2026), e a ordem segue quem age no
 * tratamento: o painel de gestão (hero), o trabalho da clínica (trilha), o
 * profissional e o paciente (vitrines), e só então o cadastro, que é do
 * fisioterapeuta e fecha a página. "Para quem é" saiu: as três vitrines que
 * vieram no lugar dele já são os três públicos, cada um com a sua tela. A
 * chamada final também saiu (17/10/2026): logo depois do cadastro, ela só
 * repetia o convite que a pessoa tinha acabado de ver.
 *
 * O primeiro elemento focável da página é o link de pular para o conteúdo: sem
 * ele, quem navega por teclado atravessa o cabeçalho inteiro a cada visita.
 */
export function LandingPage() {
  /* Chegar em `/#entrar` tem de PARAR em `#entrar`. Ver o hook: nem a carga
     direta nem a navegação do React Router rolam a página sozinhas. */
  useAncoraDeChegada();
  /* A coreografia única das animações: um observador para a página toda. */
  useCenas();
  return (
    <div className={styles.pagina}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <CabecalhoPublico />

      <main id="conteudo" className={styles.conteudo} aria-label="Conteúdo principal">
        {/* Fundo do hero PARADO (17/10/2026): duas manchas em CSS, sem canvas e
            sem animação. A lava lamp e as Ghost Fibers continuam no design system
            para voltar, se for o caso (ver `docs/claude/landing.md`). */}
        <div className={styles.trecho}>
          <Hero />
        </div>

        {/* A faixa verde: continua o palco do hero e leva a trilha da clínica e
            as duas vitrines num degradê só, sem costura entre as seções. Termina
            em onda, que é a entrada do cadastro. */}
        <div className={`${styles.faixaVerde} onda onda-so-base`}>
          <Steps />
          {SHOWCASES.map((dados, i) => (
            <Showcase key={dados.id} dados={dados} indice={i}>
              {dados.id === 'paciente' && <CompartilharPaciente />}
            </Showcase>
          ))}
        </div>

        <AuthSection />
      </main>

      <RodapePublico />
    </div>
  );
}
