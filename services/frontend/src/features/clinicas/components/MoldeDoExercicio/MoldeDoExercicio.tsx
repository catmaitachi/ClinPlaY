import { useId, type ReactNode } from 'react';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Celular } from '../../../../components/ui/Celular/Celular';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import { dataCurta, duracaoAproximada, intervaloPorExtenso } from '../../../acompanhamentos/formato';
import styles from './MoldeDoExercicio.module.css';

type Nivel = 2 | 3;

type Props = {
  /** O celular com o minijogo (`CelularDaPrevia`), no alto da lateral; a tela do exercício não tem (abre pela "Prévia"). */
  celular?: ReactNode;
  /** O vídeo de apoio (`VideoDoExercicio`), grande, à esquerda. */
  video?: ReactNode;
  /** Os tempos: lidos na tela do exercício e na prévia, editados nos formulários. */
  ajustes: ReactNode;
  /** Uma ação ao lado do título dos ajustes (o "Ajustar" da prévia). */
  acaoDosAjustes?: ReactNode;
  /** O que o paciente lê (`OrientacaoDoExercicio`, ou os campos dela), embaixo do vídeo. */
  orientacao?: ReactNode;
  /** O que vale para o molde todo e vem antes dele (nome, minijogo, exercício). */
  topo?: ReactNode;
  /** Embaixo de tudo: o erro e os botões do formulário. */
  rodape?: ReactNode;
  /** Na página, o quadro de fio fino da visão geral; na janela, a própria janela é o quadro. */
  quadro?: boolean;
  /** O nível dos títulos: 2 na página, 3 dentro de uma janela. */
  nivel?: Nivel;
  /** Nos formulários (o celular fica fora do painel, ao lado da janela): as duas colunas do mesmo tamanho, porque os campos dos ajustes pedem largura. */
  metades?: boolean;
  /** Na tela do exercício, o que se lê vai para a lateral, antes dos ajustes, e embaixo do vídeo fica `sobVideo`. */
  leituraNaLateral?: boolean;
  /** Com a leitura na lateral, o que fica embaixo do vídeo (a dificuldade por semana). */
  sobVideo?: ReactNode;
};

/**
 * O molde de um exercício, o MESMO na tela da biblioteca, nas janelas do
 * tratamento (Prévia e Ajustar) e nos formulários de exercício, no desenho de
 * uma página de vídeo: à esquerda, o vídeo grande e, embaixo dele, o que o
 * paciente lê (as instruções e os cuidados); à direita, numa lateral separada
 * por um fio, o celular (quando há) e os ajustes. Sem vídeo nem orientação
 * (adicionar, antes de escolher), a lateral se abre: o celular e os ajustes lado
 * a lado. Nos formulários (`metades`), o celular sai do molde e vai para fora do
 * painel, ao lado da janela (`NoLadoDoDialogo`), e as duas colunas ficam do
 * mesmo tamanho; na tela do exercício
 * (`leituraNaLateral`), o que se lê sobe para a lateral, antes dos ajustes, e
 * embaixo do vídeo fica a dificuldade por semana (`sobVideo`). Estreito, tudo em coluna: o vídeo, a lateral e o que se lê.
 */
export function MoldeDoExercicio({ celular, video, ajustes, acaoDosAjustes, orientacao, topo, rodape, quadro = false, nivel = 2, metades = false, leituraNaLateral = false, sobVideo }: Props) {
  const id = useId();
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  const completo = Boolean(video || orientacao);
  const embaixoDoVideo = leituraNaLateral ? sobVideo : orientacao;
  const secaoDosAjustes = (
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
  );
  return (
    <div className={styles.molde} data-quadro={quadro || undefined}>
      {topo && <div className={styles.topo}>{topo}</div>}
      <div className={styles.grade} data-completo={completo || undefined} data-metades={metades || undefined}>
        {completo && (
          <section className={styles.video} aria-label="Vídeo de apoio">
            {video}
          </section>
        )}
        <div className={styles.lado} data-com-celular={Boolean(celular) || undefined}>
          {celular && (
            <section className={styles.celular} aria-label="Prévia no celular">
              {celular}
            </section>
          )}
          {leituraNaLateral && orientacao && <div className={styles.lido}>{orientacao}</div>}
          {secaoDosAjustes}
        </div>
        {completo && embaixoDoVideo && <div className={styles.orientacao}>{embaixoDoVideo}</div>}
      </div>
      {rodape}
    </div>
  );
}

/** O celular da prévia; sem o que rodar, a tela diz por quê. */
export function CelularDaPrevia({ children, semPrevia }: { children: ReactNode | null; semPrevia?: string }) {
  return (
    <div className={styles.aparelho}>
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
  instrucoes: string;
  cuidados: string | null;
  nivel?: Nivel;
};

/** O que o paciente lê, embaixo do vídeo: as instruções e os cuidados, cada um com o seu título. */
export function OrientacaoDoExercicio({ instrucoes, cuidados, nivel = 2 }: OrientacaoProps) {
  const id = useId();
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  return (
    <>
      <section className={styles.leitura} aria-labelledby={`${id}-instrucoes`}>
        <Titulo id={`${id}-instrucoes`} className={styles.titulo}>
          <Simbolo nome="format_list_numbered" tamanho={1.15} className={styles.icone} />
          Instruções
        </Titulo>
        <p className={styles.texto}>{instrucoes}</p>
      </section>
      <section className={styles.leitura} aria-labelledby={`${id}-cuidados`}>
        <Titulo id={`${id}-cuidados`} className={styles.titulo}>
          <Simbolo nome="flag" tamanho={1.15} className={`${styles.icone} ${styles.aviso}`} />
          Cuidados
        </Titulo>
        <p className={cuidados ? styles.cuidados : styles.suave}>{cuidados ?? 'Nenhum cuidado registrado.'}</p>
      </section>
    </>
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

/**
 * Os tempos lidos, numa tabela só de fios entre as linhas: o rótulo à esquerda, o
 * valor à direita. Séries com repetições dividem a linha, como na receita do
 * acompanhamento; ida e volta têm uma cada, para caber na lateral sem quebrar.
 */
export function TabelaDeTempos({ grupo, tempos, acoes, intervaloDias, objetivo }: TabelaProps) {
  const linhas: Array<[string, ReactNode]> = [
    ...(objetivo ? ([['Objetivo', objetivo]] as Array<[string, ReactNode]>) : []),
    ['Séries', `${tempos.series} × ${tempos.repeticoes}`],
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

type DificuldadeProps = {
  nome: string;
  pontos: ReadonlyArray<{ semana: string; media: number | null }>;
  nivel?: Nivel;
};

/** A dificuldade média do exercício por semana, de todos os pacientes juntos, em linha, de 0 a 5. */
export function DificuldadeDoExercicio({ nome, pontos, nivel = 2 }: DificuldadeProps) {
  const id = useId();
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  const linha: PontoDaLinha[] = pontos.map((p) => ({ id: p.semana, rotulo: dataCurta(p.semana).split(', ')[1], valor: p.media, descricao: `Semana de ${dataCurta(p.semana)}` }));
  return (
    <section className={styles.leitura} aria-labelledby={`${id}-dificuldade`}>
      <div className={styles.cabeca}>
        <Titulo id={`${id}-dificuldade`} className={styles.titulo}>
          <Simbolo nome="monitoring" tamanho={1.15} className={styles.icone} />
          Dificuldade
        </Titulo>
        <span className={styles.nota}>média dos pacientes, por semana</span>
      </div>
      <LineChart
        compacto
        preencher
        rotulo={`Dificuldade média por semana em ${nome}, de 0 a 5, juntando os pacientes da clínica`}
        pontos={linha}
        maximo={5}
        marcas={[0, 5]}
        formatar={(v) => String(v).replace('.', ',')}
        vazio="Sem feedback ainda."
      />
    </section>
  );
}
