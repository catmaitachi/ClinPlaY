import type { ReactNode } from 'react';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Button } from '../../../../components/ui/Button/Button';
import { ArrowLeftIcon, PlayMark } from '../../../../components/ui/icons';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { VideoDoExercicio } from '../../../clinicas/components/VideoDoExercicio/VideoDoExercicio';
import { duracaoAproximada, resumoParaOPaciente } from '../../formato';
import type { AcompanhamentoDto, PrescricaoDto } from '../../types';
import styles from './PreparoDoExercicio.module.css';

type Props = {
  prescricao: PrescricaoDto;
  acompanhamento: AcompanhamentoDto;
  /** O servidor está liberando a execução: a tecla espera. */
  comecando: boolean;
  aoComecar: () => void;
  aoVoltar: () => void;
};

/** Um passo do preparo: o ícone num disco, o título e o que fazer. Todos no mesmo molde. */
function Passo({ icone, titulo, tom, children }: { icone: NomeSimbolo; titulo: string; tom?: 'aviso'; children: ReactNode }) {
  return (
    <li className={styles.passo} data-tom={tom}>
      <span className={styles.disco} aria-hidden="true">
        <Simbolo nome={icone} tamanho={1.5} />
      </span>
      <div className={styles.conteudo}>
        <h2 className={styles.tituloDoPasso}>{titulo}</h2>
        {children}
      </div>
    </li>
  );
}

/**
 * O momento antes do minijogo (27/10/2026): o cartão do início e a lista do
 * tratamento dizem só o básico, e é aqui que o paciente lê tudo com calma. Na
 * ordem em que ele faz: a posição, o movimento (com o ritmo que o jogo vai
 * conduzir), quanto e o cuidado. A execução só é pedida ao servidor no
 * "Começar": ler e voltar não deixa rastro.
 */
export function PreparoDoExercicio({ prescricao: p, acompanhamento: a, comecando, aoComecar, aoVoltar }: Props) {
  const { series, ida, volta, descanso } = p.config;

  return (
    <>
      <FaixaVerde noTopoDaTela className={styles.faixa}>
        <Button variant="link" inline className={styles.voltar} onClick={aoVoltar}>
          <ArrowLeftIcon size={18} aria-hidden="true" />
          Voltar
        </Button>
        <h1 className={styles.titulo}>{p.exercicio.nome}</h1>
        {p.objetivo && <p className={styles.objetivo}>{p.objetivo}</p>}
        <p className={styles.quem}>
          <Simbolo nome="person" tamanho={1.25} />
          {a.profissional.nome}
        </p>
      </FaixaVerde>

      <article className={styles.cartao} aria-label={`Como fazer ${p.exercicio.nome}`}>
        {p.exercicio.video && <VideoDoExercicio nome={p.exercicio.nome} video={p.exercicio.video} />}

        <ol className={styles.passos}>
          {p.posicao && (
            <Passo icone={p.posicao.icone} titulo="Posição">
              <p className={styles.texto}>{p.posicao.nome}</p>
            </Passo>
          )}

          <Passo icone="self_improvement" titulo="Movimento">
            <p className={styles.texto}>{p.exercicio.instrucoes}</p>
            {/* O ritmo é a prescrição: cada metade na largura do seu tempo, com o nome que o jogo diz. */}
            <div className={styles.ritmo}>
              <span className={styles.metade} data-metade="ida" style={{ flexGrow: ida }}>
                <strong>{p.acoes.ida}</strong>
                {ida} s
              </span>
              <span className={styles.metade} data-metade="volta" style={{ flexGrow: volta }}>
                <strong>{p.acoes.volta}</strong>
                {volta} s
              </span>
            </div>
          </Passo>

          <Passo icone="repeat" titulo="Quanto">
            <p className={styles.texto}>{resumoParaOPaciente(p.config)}</p>
            {series > 1 && <p className={styles.detalhe}>{descanso} s de descanso entre as séries</p>}
            <p className={styles.detalhe}>Cerca de {duracaoAproximada(p.config)} ao todo</p>
          </Passo>

          {p.exercicio.cuidados && (
            <Passo icone="privacy_tip" titulo="Cuidado" tom="aviso">
              <p className={styles.texto}>{p.exercicio.cuidados}</p>
            </Passo>
          )}
        </ol>
      </article>

      {/* A tecla mora numa barra fixa no pé, como a barra do paciente: vídeo e
          instrução longa nunca a empurram para fora da tela. O padding de baixo
          da página já reserva o lugar dela. */}
      <div className={styles.barra}>
        <div className={styles.barraConteudo}>
          <Button variant="primary" size="lg" onClick={aoComecar} disabled={comecando} aria-busy={comecando || undefined}>
            <PlayMark size={18} aria-hidden="true" />
            {comecando ? 'Preparando…' : 'Começar'}
          </Button>
        </div>
      </div>
    </>
  );
}
