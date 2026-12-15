import { useLayoutEffect, type CSSProperties, type ReactNode } from 'react';
import { CabecalhoPublico } from '../../../../components/layout/CabecalhoPublico/CabecalhoPublico';
import { RodapePublico } from '../../../../components/layout/RodapePublico/RodapePublico';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';
import { useCenas } from '../../../../hooks/useCenas';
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
 *
 * Usa o cabeçalho, o rodapé e a entrada da landing (17/10/2026, spec F9): quem
 * sai da apresentação para ler os termos continua no mesmo site, e o cabeçalho já
 * oferece o caminho de volta pelas seções e por "Criar conta". A abertura
 * (título e resumo) é centrada, como na landing; o corpo é leitura e fica
 * alinhado à esquerda, que é onde o olho procura o começo de cada linha.
 */
const ordem = (n: number) => ({ '--ordem': n }) as CSSProperties;

export function PaginaDocumento({
  titulo,
  resumo,
  atualizadoEm,
  children,
}: PaginaDocumentoProps) {
  useCenas();

  /* O documento abre no TOPO. A navegação do React Router não mexe na rolagem:
     vindo do rodapé da landing, a página nasceria lá embaixo, no fim de um texto
     que ninguém começou a ler. Antes da pintura e sem animação: chegar é estar
     no começo, não ser levado até ele. */
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className={styles.pagina}>
      {/* O skip link é o primeiro elemento focável da página, como na landing:
          quem navega por teclado pula o cabeçalho e cai direto no texto. */}
      <a href="#documento" className="skip-link">
        Pular para o conteúdo
      </a>

      <CabecalhoPublico />

      <main id="documento" className={styles.conteudo}>
        <header className={styles.abertura} data-cena data-flutua>
          <h1 className={styles.titulo}>
            <TextoFlutuante partes={[titulo]} />
          </h1>
          <p className={styles.resumo} data-entra="subir" style={ordem(1)}>
            {resumo}
          </p>
        </header>

        <div className={styles.corpo}>{children}</div>

        {atualizadoEm && <p className={styles.atualizado}>Última revisão: {atualizadoEm}.</p>}
      </main>

      <RodapePublico />
    </div>
  );
}
