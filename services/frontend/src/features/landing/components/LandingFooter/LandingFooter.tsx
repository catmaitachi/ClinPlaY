import { Link } from 'react-router-dom';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { CONTATOS } from '../../content';
import styles from './LandingFooter.module.css';

/**
 * Rodapé da tela de apresentação.
 *
 * Peça FLAT do começo ao fim: é informação de encerramento, e relevo aqui
 * competiria com a chamada final logo acima — que é o que precisa ser clicado.
 *
 * ---- O que ele deixou de fazer (04/09/2026) ----
 *
 * Ele tinha três colunas de links: "Plataforma" (as âncoras das seções),
 * "Contato" e "Conta" (entrar, criar conta, recuperar senha). Duas saíram, e o
 * motivo das duas é o mesmo: **repetição**.
 *
 * - As âncoras já moram no cabeçalho, que é fixo e portanto está na tela no
 *   exato momento em que alguém termina de ler o rodapé. Repeti-las embaixo é
 *   oferecer duas vezes o mesmo caminho e obrigar a manter as duas listas em dia.
 * - Entrar e criar conta acontecem NESTA página, no cartão da seção de cadastro.
 *   Um link de rodapé para uma âncora que já tem botão em quatro lugares da
 *   página não acrescenta caminho, acrescenta lugar para esquecer de atualizar.
 *
 * Saíram junto as duas frases de efeito ("Reabilitação acompanhada de perto…" e
 * "Feito para quem trata e para quem se trata"). Elas não diziam nada que a
 * página inteira acima já não tivesse dito melhor, e assinatura de rodapé é o
 * lugar clássico onde texto assim se acumula sem ninguém reler.
 *
 * ---- O que sobrou, e por que cada peça está aqui ----
 *
 * Duas perguntas, e só elas, levam alguém ao fim de uma página: "com quem eu
 * falo" e "o que rege o uso disto". Daí as duas colunas.
 *
 * Os DOCUMENTOS subiram da linha de base para coluna própria. A versão anterior
 * os punha lá embaixo, em texto apagado, com a justificativa de não competirem
 * com a navegação do produto logo acima; sem essa navegação, não há competição, e
 * num produto que trata dado de saúde eles não são miudeza de rodapé.
 *
 * A MARCA é a assinatura, e por isso é a empilhada e grande, não a horizontal de
 * cabeçalho: aqui ela não divide linha com nada nem precisa caber numa barra, e o
 * que ela faz é encerrar a página. O direito autoral vive debaixo dela, que é
 * onde uma assinatura leva a data — e assim o rodapé perde a faixa de base
 * inteira, que existia para carregar uma linha curta.
 */
export function LandingFooter() {
  return (
    <footer className={styles.rodape}>
      <div className={styles.conteudo}>
        <div className={styles.marca}>
          {/* Grande: no rodapé a marca não divide linha com nada nem precisa
              caber numa barra, e é o tamanho que a faz encerrar a página em vez
              de parecer um selo esquecido no canto. */}
          <Logo size={64} />
          <p className={styles.copyright}>© {new Date().getFullYear()} ClinPlaY</p>
        </div>

        <nav className={styles.colunas} aria-label="Rodapé">
          <div className={styles.coluna}>
            <h2 className={styles.colunaTitulo}>Contato</h2>
            {CONTATOS.map((contato) => (
              <a key={contato.href} href={contato.href} className={styles.linkContato}>
                <Simbolo
                  nome={contato.tipo === 'telefone' ? 'call' : contato.tipo === 'suporte' ? 'support_agent' : 'mail'}
                />
                {contato.rotulo}
              </a>
            ))}
          </div>

          <div className={styles.coluna}>
            <h2 className={styles.colunaTitulo}>Documentos</h2>
            {/* Link de verdade, não `href="#"`: num produto que trata dado de
                saúde, a ausência deles é jurídica antes de ser de design, e um
                link morto no lugar seria pior que a ausência. */}
            <Link to="/privacidade" className={`${styles.link} ${styles.linkContato}`}>
              <Simbolo nome="privacy_tip" />
              Privacidade
            </Link>
            <Link to="/termos" className={`${styles.link} ${styles.linkContato}`}>
              <Simbolo nome="gavel" />
              Termos de uso
            </Link>
          </div>
        </nav>
      </div>
    </footer>
  );
}
