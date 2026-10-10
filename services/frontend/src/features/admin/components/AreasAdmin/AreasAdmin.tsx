import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChartIcon, ClinicIcon, CouncilIcon, TicketIcon, UsersIcon } from '../../../../components/ui/icons/index';
import { AREAS_ADMIN } from '../../constants';
import styles from './AreasAdmin.module.css';

type AreasAdminProps = {
  /** Número de destaque por área, quando ela já mede alguma coisa. */
  numeros?: Partial<Record<string, { valor: string; rotulo: string }>>;
};

/* Os ícones ficam AQUI e não em `constants.ts`: aquele arquivo é dado, e JSX
   dentro dele o transformaria em componente disfarçado, além de arrastar a árvore
   de ícones para qualquer lugar que só quisesse ler os títulos. */
const ICONES: Record<string, ReactNode> = {
  conselhos: <CouncilIcon size={20} />,
  cupons: <TicketIcon size={20} />,
  usuarios: <UsersIcon size={20} />,
  clinicas: <ClinicIcon size={20} />,
  estatisticas: <ChartIcon size={20} />,
};

/**
 * O mapa da administração: as quatro áreas, com o número de destaque de cada uma.
 *
 * É a primeira coisa da página porque responde à pergunta que o administrador
 * chega fazendo, que é "o que existe aqui e como está". As seções de trabalho
 * vêm depois, na mesma página, e o card da área ativa é âncora para a dela.
 *
 * ---- Hover não mente ----
 *
 * O card da área que existe é um link e se comporta como um: sobe e ganha
 * contorno ao ponteiro. Os das três que ainda não existem ficam PARADOS, sem
 * elevação e sem contorno, porque elevação é promessa de clique. É a mesma regra
 * que mantém os passos do "como funciona" da landing imóveis.
 */
export function AreasAdmin({ numeros = {} }: AreasAdminProps) {
  return (
    <ul className={styles.grade}>
      {AREAS_ADMIN.map((area) => {
        const numero = numeros[area.id];
        const conteudo = (
          <>
            <span className={styles.icone} aria-hidden="true">
              {ICONES[area.id]}
            </span>

            <span className={styles.titulo}>{area.titulo}</span>
            <span className={styles.descricao}>{area.descricao}</span>

            <span className={styles.medida}>
              {numero ? (
                <>
                  <strong className={styles.valor}>{numero.valor}</strong>
                  <span className={styles.rotuloMedida}>{numero.rotulo}</span>
                </>
              ) : (
                /* Nem número inventado nem espaço vazio: a linha diz por que não
                   há número, que é a única informação honesta que esta área tem
                   para dar hoje. */
                <span className={styles.emBreve}>{area.href ? 'Acessar' : 'Em breve'}</span>
              )}
            </span>
          </>
        );

        return (
          <li key={area.id}>
            {area.href ? (
              area.href.startsWith('#') ? (
                <a href={area.href} className={`${styles.card} ${styles.ativo}`}>{conteudo}</a>
              ) : <Link to={area.href} className={`${styles.card} ${styles.ativo}`}>{conteudo}</Link>
            ) : (
              <div className={styles.card} aria-disabled="true">
                {conteudo}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
