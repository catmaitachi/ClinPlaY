import { useId, type ReactNode } from 'react';
import { Celular } from '../../../../components/ui/Celular/Celular';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import { duracaoAproximada, intervaloPorExtenso } from '../../../acompanhamentos/formato';
import { VideoDoExercicio } from '../VideoDoExercicio/VideoDoExercicio';
import styles from './MoldeDoExercicio.module.css';

type Nivel = 2 | 3;

type Props = {
  /** O celular com o minijogo, sozinho à esquerda. */
  previa: ReactNode;
  /** O que o paciente lê (o vídeo, as instruções e os cuidados), à direita, antes dos ajustes. */
  orientacao?: ReactNode;
  /** Os tempos: lidos na tela do exercício e na prévia, editados nos formulários. */
  ajustes: ReactNode;
  /** Uma ação ao lado do título dos ajustes (o "Ajustar" da prévia). */
  acaoDosAjustes?: ReactNode;
  /** O que vale para as duas colunas e vem antes delas (nome, minijogo, exercício). */
  topo?: ReactNode;
  /** Embaixo das duas colunas: o erro e os botões do formulário. */
  rodape?: ReactNode;
  /** Na página, o quadro de fio fino da visão geral; na janela, a própria janela é o quadro. */
  quadro?: boolean;
  /** O nível do título das colunas: 2 na página, 3 dentro de uma janela. */
  nivel?: Nivel;
};

/**
 * O molde de um exercício, o MESMO na tela da biblioteca e nas janelas do
 * tratamento (Prévia e Ajustar) e nos formulários de exercício: duas colunas
 * separadas por um fio, a "Prévia" (só o celular com o minijogo, que gruda ao
 * rolar) à esquerda e, à direita, o que o paciente lê (o vídeo, as instruções e
 * os cuidados) e, embaixo, os "Ajustes" (os tempos). Estreito, tudo em coluna,
 * com o celular primeiro.
 */
export function MoldeDoExercicio({ previa, orientacao, ajustes, acaoDosAjustes, topo, rodape, quadro = false, nivel = 2 }: Props) {
  const id = useId();
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  return (
    <div className={styles.molde} data-quadro={quadro || undefined}>
      {topo && <div className={styles.topo}>{topo}</div>}
      <div className={styles.metades}>
        <section className={styles.metade} aria-labelledby={`${id}-previa`}>
          <Titulo id={`${id}-previa`} className={styles.titulo}>
            <Simbolo nome="sports_esports" tamanho={1.15} className={styles.icone} />
            Prévia
          </Titulo>
          {previa}
        </section>
        <div className={styles.metade}>
          {orientacao && <div className={styles.lido}>{orientacao}</div>}
          <section className={styles.ajustes} aria-labelledby={`${id}-ajustes`}>
            <div className={styles.cabeca}>
              <Titulo id={`${id}-ajustes`} className={styles.titulo}>
                <Simbolo nome="tune" tamanho={1.15} className={styles.icone} />
                Ajustes
              </Titulo>
              {acaoDosAjustes}
            </div>
            {ajustes}
          </section>
        </div>
      </div>
      {rodape}
    </div>
  );
}

/** O celular da prévia; sem o que rodar, a tela diz por quê. */
export function CelularDaPrevia({ children, semPrevia }: { children: ReactNode | null; semPrevia?: string }) {
  return (
    <div className={styles.celular}>
      <Celular>
        {children ?? (
          <p className={styles.semPrevia}>
            <Simbolo nome="sports_esports" tamanho={1.8} />
            {semPrevia}
          </p>
        )}
      </Celular>
    </div>
  );
}

type OrientacaoProps = {
  nome: string;
  video: string | null;
  instrucoes: string;
  cuidados: string | null;
  /** Sem vídeo, quem edita vê o convite para adicionar um. */
  aoAdicionarVideo?: () => void;
  nivel?: Nivel;
};

/** O que o paciente lê, ao lado do celular: o vídeo, as instruções e os cuidados. */
export function OrientacaoDoExercicio({ nome, video, instrucoes, cuidados, aoAdicionarVideo, nivel = 2 }: OrientacaoProps) {
  const id = useId();
  const Rotulo = nivel === 2 ? 'h3' : 'h4';
  return (
    <div className={styles.orientacao}>
      <VideoDoExercicio nome={nome} video={video} aoAdicionar={aoAdicionarVideo} />
      <section aria-labelledby={`${id}-instrucoes`}>
        <Rotulo id={`${id}-instrucoes`} className={styles.rotulo}>
          Instruções
        </Rotulo>
        <p className={styles.texto}>{instrucoes}</p>
      </section>
      <section aria-labelledby={`${id}-cuidados`}>
        <Rotulo id={`${id}-cuidados`} className={styles.rotulo}>
          Cuidados
        </Rotulo>
        <p className={cuidados ? styles.cuidados : styles.suave}>{cuidados ?? 'Nenhum cuidado registrado.'}</p>
      </section>
    </div>
  );
}

type TabelaProps = {
  /** O nome da parte, no alto da tabela ("Tempos recomendados", "Para este paciente"). */
  grupo: string;
  tempos: ConfiguracaoDeTempos;
  acoes: AcoesDoExercicio;
  intervaloDias: number;
  objetivo?: string | null;
};

/** Os tempos lidos, numa tabela só de fios entre as linhas: o rótulo à esquerda, o valor à direita. */
export function TabelaDeTempos({ grupo, tempos, acoes, intervaloDias, objetivo }: TabelaProps) {
  const linhas: Array<[string, ReactNode]> = [
    ...(objetivo ? ([['Objetivo', objetivo]] as Array<[string, ReactNode]>) : []),
    ['Séries', tempos.series],
    ['Repetições', tempos.repeticoes],
    ['Ida', `${acoes.ida} · ${tempos.ida} s`],
    ['Volta', `${acoes.volta} · ${tempos.volta} s`],
    ['Descanso', `${tempos.descanso} s`],
    ['Intervalo', intervaloPorExtenso(intervaloDias)],
    ['Por vez', duracaoAproximada(tempos)],
  ];
  return (
    <table className={styles.tabela}>
      <caption className={styles.grupo}>{grupo}</caption>
      <tbody>
        {linhas.map(([rotulo, valor]) => (
          <tr key={rotulo}>
            <th scope="row">{rotulo}</th>
            <td data-texto={rotulo === 'Objetivo' || undefined}>{valor}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
