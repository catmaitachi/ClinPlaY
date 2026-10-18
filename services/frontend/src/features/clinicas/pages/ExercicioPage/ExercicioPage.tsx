import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { intervaloPorExtenso } from '../../../acompanhamentos/formato';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoExercicio, mensagemDeErro } from '../../api';
import { FormularioDeExercicio } from '../../components/FormularioDeExercicio/FormularioDeExercicio';
import { PreviaDoExercicio } from '../../components/PreviaDoExercicio/PreviaDoExercicio';
import { useClinicaAberta } from '../../contexto';
import type { DetalheDoExercicio } from '../../types';
import styles from '../detalhe.module.css';

/**
 * Um exercício da biblioteca: a caixa de prévia com o minijogo nos tempos
 * recomendados, as instruções, os cuidados, o vídeo e os tempos. Quem tem a
 * permissão de exercícios edita ali mesmo.
 */
export function ExercicioPage() {
  const { exercicioId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoExercicio>(caminhoDoExercicio(aberta.clinicaId, exercicioId), mensagemDeErro);
  const e = useUltimoValor(consulta.dados);
  const [editando, setEditando] = useState(false);

  return (
    <div className={styles.pagina}>
      <ButtonLink to={`/clinicas/${aberta.clinicaId}/exercicios`} variant="link" inline className={styles.voltar}>
        <ArrowLeftIcon size={16} aria-hidden="true" />
        Exercícios
      </ButtonLink>

      {consulta.carregando && !e && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o exercício" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {e && (
        <>
          <header className={styles.cabeca}>
            <div className={styles.identidade}>
              <h1 className={styles.titulo}>{e.nome}</h1>
              <div className={styles.chips}>
                <span className={styles.chip}>{metadadosDe(e.minijogo)?.nome}</span>
                <span className={styles.chip}>
                  {e.prescricoesAtivas === 0 ? 'Nenhuma prescrição ativa' : e.prescricoesAtivas === 1 ? '1 prescrição ativa' : `${e.prescricoesAtivas} prescrições ativas`}
                </span>
              </div>
            </div>
            {e.podeEditar && !editando && (
              <Button type="button" variant="link" inline onClick={() => setEditando(true)}>
                Editar
              </Button>
            )}
          </header>

          {editando ? (
            <FormularioDeExercicio
              clinicaId={aberta.clinicaId}
              exercicio={e}
              aoCancelar={() => setEditando(false)}
              aoSalvar={() => {
                setEditando(false);
                consulta.recarregar();
                aberta.recarregar();
              }}
            />
          ) : (
            <>
              <PreviaDoExercicio key={`${e.minijogo}-${JSON.stringify(e.tempos)}`} minijogo={e.minijogo} tempos={e.tempos} />

              <section className={styles.bloco} aria-labelledby="instrucoes">
                <h2 id="instrucoes" className={styles.subtitulo}>
                  Instruções
                </h2>
                <p className={styles.texto}>{e.instrucoes}</p>
              </section>

              <section className={styles.bloco} aria-labelledby="cuidados">
                <h2 id="cuidados" className={styles.subtitulo}>
                  Cuidados
                </h2>
                <p className={e.cuidados ? styles.texto : styles.suave}>{e.cuidados ?? 'Nenhum cuidado registrado.'}</p>
              </section>

              <section className={styles.bloco} aria-labelledby="tempos">
                <h2 id="tempos" className={styles.subtitulo}>
                  Tempos recomendados
                </h2>
                <dl className={styles.ficha}>
                  <div>
                    <dt>Séries</dt>
                    <dd>{e.tempos.series}</dd>
                  </div>
                  <div>
                    <dt>Repetições</dt>
                    <dd>{e.tempos.repeticoes}</dd>
                  </div>
                  <div>
                    <dt>Ida e volta</dt>
                    <dd>
                      {e.tempos.ida} s e {e.tempos.volta} s
                    </dd>
                  </div>
                  <div>
                    <dt>Descanso</dt>
                    <dd>{e.tempos.descanso} s</dd>
                  </div>
                  <div>
                    <dt>Intervalo</dt>
                    <dd>{intervaloPorExtenso(e.intervaloDias)}</dd>
                  </div>
                </dl>
              </section>

              <section className={styles.bloco} aria-labelledby="video">
                <h2 id="video" className={styles.subtitulo}>
                  Vídeo
                </h2>
                {e.video ? (
                  <a href={e.video} target="_blank" rel="noreferrer" className={styles.link}>
                    {e.video}
                  </a>
                ) : (
                  <p className={styles.suave}>Sem vídeo de apoio.</p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
