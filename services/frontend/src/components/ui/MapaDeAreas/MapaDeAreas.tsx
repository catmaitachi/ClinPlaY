import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './MapaDeAreas.module.css';

/** Uma área do mapa. Sem `href`, ela ainda não existe e aparece inerte. */
export type AreaDoMapa = {
  id: string;
  titulo: string;
  descricao: string;
  /** Rota (`/clinicas/…`) ou âncora (`#descontos`). Ausente enquanto a área não existe. */
  href?: string;
};

type MapaDeAreasProps = {
  areas: readonly AreaDoMapa[];
  /**
   * O ícone de cada área, por id.
   *
   * Vem de quem usa, e não do arquivo de dados das áreas: JSX dentro de um arquivo de
   * constantes o transformaria em componente disfarçado, e arrastaria os ícones para
   * qualquer lugar que só quisesse ler os títulos.
   */
  icones: Record<string, ReactNode>;
  /** Número de destaque por área, quando ela já mede alguma coisa. */
  numeros?: Partial<Record<string, { valor: string; rotulo: string }>>;
};

/**
 * O mapa de uma área do produto: os cartões do que existe ali, cada um com o número que o
 * resume.
 *
 * ---- Nasceu na home do administrador, e subiu ao ganhar o segundo dono ----
 *
 * A gestão da clínica precisa da mesma peça, com outras áreas e outros ícones. Uma cópia
 * dentro da feature dela seria duas grades para manter iguais. O `AreasAdmin` continua com
 * a versão dele por enquanto; migrá-lo para cá é uma troca mecânica, deixada para quando
 * aquele arquivo for aberto por outro motivo.
 *
 * ---- Hover não mente ----
 *
 * O cartão da área que existe é um link e se comporta como um: sobe e ganha relevo ao
 * ponteiro. Os das que ainda não existem ficam PARADOS, porque elevação é promessa de
 * clique.
 *
 * ---- Nenhum zero inventado ----
 *
 * Área sem número diz o que ela é agora: "Acessar" quando abre, "Em breve" quando ainda
 * não existe. Zero, numa tela de gestão, parece dado.
 */
export function MapaDeAreas({ areas, icones, numeros = {} }: MapaDeAreasProps) {
  return (
    <ul className={styles.grade}>
      {areas.map((area) => {
        const numero = numeros[area.id];
        const conteudo = (
          <>
            <span className={styles.icone} aria-hidden="true">{icones[area.id]}</span>
            <span className={styles.titulo}>{area.titulo}</span>
            <span className={styles.descricao}>{area.descricao}</span>
            <span className={styles.medida}>
              {numero ? (
                <>
                  <strong className={styles.valor}>{numero.valor}</strong>
                  <span className={styles.rotuloMedida}>{numero.rotulo}</span>
                </>
              ) : (
                <span className={styles.semNumero}>{area.href ? 'Acessar' : 'Em breve'}</span>
              )}
            </span>
          </>
        );
        const classe = `${styles.card} ${styles.ativo}`;

        return (
          <li key={area.id}>
            {!area.href ? (
              <div className={styles.card} aria-disabled="true">{conteudo}</div>
            ) : area.href.startsWith('#') ? (
              <a href={area.href} className={classe}>{conteudo}</a>
            ) : (
              <Link to={area.href} className={classe}>{conteudo}</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
