import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import { PaginaDocumento } from '../../components/PaginaDocumento/PaginaDocumento';
import styles from '../../components/PaginaDocumento/PaginaDocumento.module.css';

/**
 * Rota desconhecida.
 *
 * Antes o `*` mandava direto para a landing com `replace`. A intenção estava
 * certa (quem digitou errado pode nem ter conta, e a apresentação é o que
 * responde "o que é isto?"), mas o redirecionamento mudo faz a pessoa achar que
 * o link estava errado em vez de saber que a página não existe, e some com o
 * endereço digitado antes de ela poder conferir o que errou.
 *
 * A tela diz o que aconteceu e oferece os dois caminhos que fazem sentido daqui:
 * a apresentação e a entrada. A URL fica na barra, intacta.
 *
 * Uma frase só (17/10/2026): o parágrafo que pedia aviso por e-mail de link
 * quebrado saiu com a direção de pouco texto. A entrada é `link` ao lado da
 * tecla 3D, que anda sozinha.
 */
export function NaoEncontradaPage() {
  return (
    <PaginaDocumento
      titulo="Esta página não existe"
      resumo="O endereço pode estar errado, ou a página mudou de lugar."
    >
      <div className={styles.acoes}>
        <ButtonLink to="/" variant="primary" inline>
          <PlayMark size={15} aria-hidden="true" />
          Ir para a apresentação
        </ButtonLink>
        <ButtonLink to="/#entrar" variant="link" inline>
          Entrar na minha conta
        </ButtonLink>
      </div>
    </PaginaDocumento>
  );
}
