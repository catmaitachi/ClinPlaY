import { Link } from 'react-router-dom';
import { PlayMark } from '../../ui/icons';
import styles from './RodapePublico.module.css';

/**
 * Rodapé da tela de apresentação (17/10/2026, a pedido do dono): uma linha com os
 * documentos e o direito autoral, e embaixo a marca do tamanho da página,
 * apagando num degradê bem no fim dela.
 *
 * Os DOCUMENTOS ficam: num produto que trata dado de saúde, eles não são miudeza,
 * e são links de verdade. A coluna de CONTATO saiu nesta versão; os valores dela
 * ainda eram de trabalho (ver `CONTATOS` em `content.ts`), e voltam quando houver
 * canais que alguém atende.
 *
 * A marca grande é assinatura, não informação: a mesma já está no cabeçalho,
 * então esta fica fora da árvore de acessibilidade. É a marca toda em BRANCO,
 * palavra e triângulo (pedido do dono, 17/10/2026): marca d'água apagando no fim
 * da página, e não a logo colorida repetida em tamanho grande. Usa a tipografia,
 * o tracking e a posição do triângulo do `Logo`.
 */
export function RodapePublico() {
  return (
    /* O topo em onda é a entrada orgânica do rodapé, a mesma das outras faixas. */
    <footer className={`${styles.rodape} onda onda-so-topo`}>
      {/* Tudo no eixo do centro: o direito autoral, os documentos logo abaixo
          dele, e a marca apagando embaixo. */}
      <div className={styles.topo}>
        <p className={styles.copyright}>© {new Date().getFullYear()} ClinPlaY</p>
        <nav className={styles.documentos} aria-label="Documentos">
          <Link to="/privacidade" className={styles.link}>
            Privacidade
          </Link>
          <Link to="/termos" className={styles.link}>
            Termos de uso
          </Link>
          <Link to="/consentimento" className={styles.link}>
            Consentimento
          </Link>
        </nav>
      </div>

      <div className={styles.assinatura} aria-hidden="true">
        <p className={styles.marca}>
          <span className={styles.clin}>Clin</span>
          <span className={styles.play}>
            PlaY
            {/* O triângulo fica FORA do fluxo, preso ao "PlaY" como no `Logo`:
                a palavra continua centrada pela largura dela, sem o símbolo
                empurrar nada para o lado. */}
            <PlayMark className={styles.simbolo} />
          </span>
        </p>
      </div>
    </footer>
  );
}
