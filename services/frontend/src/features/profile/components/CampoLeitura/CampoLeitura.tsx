import type { ReactNode } from 'react';
import styles from './CampoLeitura.module.css';

type CampoLeituraProps = {
  rotulo: string;
  /** Ícone do mesmo assunto do campo, à esquerda do valor. */
  icone: ReactNode;
  /** Valor já formatado para leitura. Vazio vira o traço de "não informado". */
  valor?: string;
  /** Nota curta abaixo do valor, para explicar por que ele não se edita aqui. */
  nota?: string;
  /** Ocupa as duas colunas da grade. Para valor longo, como o nome completo. */
  largo?: boolean;
  /** O estado do dado ao lado do valor, como "Confirmado" ou o botão de confirmar. */
  estado?: ReactNode;
};

/**
 * Um dado do perfil em modo de leitura: rótulo, ícone e valor.
 *
 * É a peça que se repete nos três cartões da tela, e por isso vive num arquivo
 * próprio. Fica na feature, não no design system: ele entra quando uma segunda
 * tela precisar do mesmo par, e não antes.
 *
 * FLAT de propósito. Ele informa e não se clica, então não leva relevo nenhum
 * (a versão editável do mesmo dado é que é poço, porque recebe conteúdo).
 */
export function CampoLeitura({ rotulo, icone, valor, nota, largo, estado }: CampoLeituraProps) {
  return (
    <div className={[styles.campo, largo && styles.largo].filter(Boolean).join(' ')}>
      <dt className={styles.rotulo}>{rotulo}</dt>
      <dd className={styles.valor}>
        <span className={styles.icone} aria-hidden="true">
          {icone}
        </span>
        {/* Sem valor, o traço diz "está vazio" onde o branco diria "está
            carregando". São estados diferentes e o usuário precisa distinguir. */}
        <span className={valor ? undefined : styles.vazio}>{valor || 'Não informado'}</span>
        {estado}
      </dd>
      {nota && <p className={styles.nota}>{nota}</p>}
    </div>
  );
}
