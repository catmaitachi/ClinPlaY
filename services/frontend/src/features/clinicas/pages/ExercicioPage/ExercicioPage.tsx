import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Celular } from '../../../../components/ui/Celular/Celular';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { intervaloPorExtenso } from '../../../acompanhamentos/formato';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoExercicio, excluirExercicio, mensagemDeErro } from '../../api';
import { FormularioDeExercicio } from '../../components/FormularioDeExercicio/FormularioDeExercicio';
import { PreviaDoExercicio } from '../../components/PreviaDoExercicio/PreviaDoExercicio';
import { VideoDoExercicio } from '../../components/VideoDoExercicio/VideoDoExercicio';
import { useClinicaAberta } from '../../contexto';
import type { DetalheDoExercicio } from '../../types';
import styles from '../detalhe.module.css';
import local from './ExercicioPage.module.css';

type Janela = 'editar' | 'excluir' | null;

/**
 * Um exercício da biblioteca, no mesmo molde dos formulários de exercício: à
 * esquerda o vídeo de apoio em destaque, as instruções, os cuidados e os tempos;
 * à direita, num celular, a prévia do minijogo nos tempos recomendados. Quem tem
 * a permissão de exercícios edita e exclui por janelas que descem do topo.
 */
export function ExercicioPage() {
  const { exercicioId = '' } = useParams();
  const aberta = useClinicaAberta();
  const navigate = useNavigate();
  const consulta = useConsulta<DetalheDoExercicio>(caminhoDoExercicio(aberta.clinicaId, exercicioId), mensagemDeErro);
  const e = useUltimoValor(consulta.dados);
  const [janela, setJanela] = useState<Janela>(null);
  const fechar = () => setJanela(null);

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
            {e.podeEditar && (
              <div className={local.acoes}>
                <Pilula icone="edit" onClick={() => setJanela('editar')}>
                  Editar
                </Pilula>
                <Pilula icone="delete" tom="perigo" onClick={() => setJanela('excluir')}>
                  Excluir
                </Pilula>
              </div>
            )}
          </header>

          <div className={local.corpo}>
            <div className={local.grade}>
              <div className={local.info}>
                <VideoDoExercicio nome={e.nome} video={e.video} aoAdicionar={e.podeEditar ? () => setJanela('editar') : undefined} />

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
                  <dl className={`${styles.ficha} ${local.ficha}`}>
                    <div>
                      <dt>Séries</dt>
                      <dd>{e.tempos.series}</dd>
                    </div>
                    <div>
                      <dt>Repetições</dt>
                      <dd>{e.tempos.repeticoes}</dd>
                    </div>
                    <div>
                      <dt>
                        {e.acoes.ida} e {e.acoes.volta.toLowerCase()}
                      </dt>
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
              </div>

              <div className={local.previa}>
                <Celular>
                  <PreviaDoExercicio key={`${e.minijogo}-${JSON.stringify([e.tempos, e.acoes])}`} minijogo={e.minijogo} tempos={e.tempos} acoes={e.acoes} formato="celular" />
                </Celular>
              </div>
            </div>
          </div>

          <Dialogo aberto={janela === 'editar'} titulo="Editar o exercício" largura="largo" aoFechar={fechar}>
            <FormularioDeExercicio
              modo="editar"
              clinicaId={aberta.clinicaId}
              exercicio={e}
              aoCancelar={fechar}
              aoSalvar={() => {
                fechar();
                consulta.recarregar();
                aberta.recarregar();
              }}
            />
          </Dialogo>

          <Dialogo aberto={janela === 'excluir'} titulo="Excluir o exercício" aoFechar={fechar}>
            <Excluir
              exercicio={e}
              aoCancelar={fechar}
              aoExcluir={() => {
                aberta.recarregar();
                void navigate(`/clinicas/${aberta.clinicaId}/exercicios`, { replace: true });
              }}
            />
          </Dialogo>
        </>
      )}
    </div>
  );
}

/** Excluir é arquivar quando o exercício já foi prescrito (EXE-Q3): a janela diz que onde ele está, ele fica. */
function Excluir({ exercicio: e, aoCancelar, aoExcluir }: { exercicio: DetalheDoExercicio; aoCancelar: () => void; aoExcluir: () => void }) {
  const { clinicaId } = useClinicaAberta();
  const acao = useAcao(mensagemDeErro);

  async function excluir() {
    const r = await acao.executar(() => excluirExercicio(clinicaId, e.id), '');
    if (r.ok) aoExcluir();
  }

  return (
    <div className={local.janela}>
      <p className={local.aviso}>
        <strong>{e.nome}</strong> sai da biblioteca e não pode mais ser prescrito.
        {e.prescricoesAtivas > 0 && ' Nos acompanhamentos em que já está, ele continua valendo.'}
      </p>
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="button" variant="perigo" size="sm" inline onClick={() => void excluir()} disabled={acao.enviando}>
          {acao.enviando ? 'Excluindo…' : 'Excluir exercício'}
        </Button>
      </AcoesDoDialogo>
    </div>
  );
}
