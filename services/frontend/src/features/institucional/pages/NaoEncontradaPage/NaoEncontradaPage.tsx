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
 */
export function NaoEncontradaPage() {
  return (
    <PaginaDocumento
      titulo="Esta página não existe"
      resumo="O endereço que você abriu não corresponde a nenhuma tela do ClinPlaY. Pode ser um link antigo, um endereço digitado com um caractere a mais, ou uma página que mudou de lugar."
    >
      <p>
        Se você chegou por um link que estava dentro do próprio site, vale nos avisar em{' '}
        <a href="mailto:suporte@clinplay.com.br">suporte@clinplay.com.br</a>. É o tipo de coisa
        que só descobrimos quando alguém conta.
      </p>

      <div className={styles.acoes}>
        <ButtonLink to="/" variant="primary" inline>
          <PlayMark size={15} aria-hidden="true" />
          Ir para a apresentação
        </ButtonLink>
        <ButtonLink to="/#entrar" variant="neu" inline>
          Entrar na minha conta
        </ButtonLink>
      </div>
    </PaginaDocumento>
  );
}
