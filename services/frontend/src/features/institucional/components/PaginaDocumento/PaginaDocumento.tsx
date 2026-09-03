import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import styles from './PaginaDocumento.module.css';

type PaginaDocumentoProps = {
  titulo: string;
  /** Uma linha sob o título dizendo do que a página trata. */
  resumo: string;
  /** Data da última revisão, quando o documento tem uma. */
  atualizadoEm?: string;
  children: ReactNode;
};

/**
 * Casca das páginas de texto do site: privacidade, termos e a de rota não
 * encontrada.
 *
 * Existe para as três terem a mesma medida de linha, o mesmo caminho de volta e
 * a mesma hierarquia de título. Três páginas de leitura montadas separadamente
 * viram três larguras de coluna diferentes, e a diferença aparece na hora em
 * que alguém navega de uma para a outra.
 *
 * Fica FORA do `AuthShell`: são páginas públicas, e ninguém precisa de sessão
 * para ler uma política de privacidade. Isso também as mantém longe do SDK do
 * Supabase no pacote.
 */
export function PaginaDocumento({
  titulo,
  resumo,
  atualizadoEm,
  children,
}: PaginaDocumentoProps) {
  return (
    <div className={styles.pagina}>
      {/* O skip link é o primeiro elemento focável da página, como na landing:
          quem navega por teclado pula a barra e cai direto no texto. */}
      <a href="#documento" className="skip-link">
        Pular para o conteúdo
      </a>

      <header className={styles.topo}>
        <Link to="/" aria-label="ClinPlaY, ir para a página inicial">
          <LogoHorizontal height={30} />
        </Link>

        <ButtonLink to="/" variant="ghost" size="sm" inline>
          <ArrowLeftIcon size={16} aria-hidden="true" />
          Voltar ao início
        </ButtonLink>
      </header>

      <main id="documento" className={styles.conteudo}>
        <h1 className={styles.titulo}>{titulo}</h1>
        <p className={styles.resumo}>{resumo}</p>

        <div className={styles.corpo}>{children}</div>

        {atualizadoEm && <p className={styles.atualizado}>Última revisão: {atualizadoEm}.</p>}
      </main>
    </div>
  );
}
