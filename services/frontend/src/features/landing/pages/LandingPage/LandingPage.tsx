import { SHOWCASES } from '../../content';
import { AuthSection } from '../../components/AuthSection/AuthSection';
import { CompartilharPaciente } from '../../components/CompartilharPaciente/CompartilharPaciente';
import { Hero } from '../../components/Hero/Hero';
import { LandingFooter } from '../../components/LandingFooter/LandingFooter';
import { LandingHeader } from '../../components/LandingHeader/LandingHeader';
import { Showcase } from '../../components/Showcase/Showcase';
import { Steps } from '../../components/Steps/Steps';
import { LavaLamp } from '../../../../components/background/LavaLamp';
import { useTemaAtivo } from '../../../../lib/tema';
import { useAncoraDeChegada } from '../../hooks/useAncoraDeChegada';
import { useCenas } from '../../hooks/useCenas';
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
  /* A ÚNICA leitura de tema em componente do projeto, e ela é justificada: as cores do
     shader são uniformes numéricos, e nenhum `var(--cp-*)` chega até lá. Todo o resto
     desta página troca de cor sozinho, sem render nenhum. Ver `useTemaAtivo`. */
  const paleta = useTemaAtivo() === 'escuro' ? 'verdeEscuro' : 'verde';

  return (
    <div className={styles.pagina}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <LandingHeader />

      <main id="conteudo" className={styles.conteudo} aria-label="Conteúdo principal">
        {/* As bolhas rolam COM a página: uma lava lamp por trecho claro, atrás
            dele. Presa à janela, ela parecia papel de parede parado enquanto o
            conteúdo corria por cima (rejeitada em 17/10/2026). Cada uma para
            quando sai da tela, então só uma ou duas rodam por vez. */}
        <div className={styles.trecho}>
          <LavaLamp className={styles.lava} paleta={paleta} />
          <Hero />
        </div>

        <Steps />

        <div className={`${styles.recursos} ${styles.trecho}`}>
          <LavaLamp className={styles.lava} paleta={paleta} />
          {SHOWCASES.map((dados, i) => (
            <Showcase key={dados.id} dados={dados} indice={i}>
              {dados.id === 'paciente' && <CompartilharPaciente />}
            </Showcase>
          ))}
        </div>

        <div className={styles.trecho}>
          <LavaLamp className={styles.lava} paleta={paleta} />
          <AuthSection />
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
