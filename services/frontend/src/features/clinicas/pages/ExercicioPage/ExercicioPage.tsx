import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Celular } from '../../../../components/ui/Celular/Celular';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { intervaloPorExtenso } from '../../../acompanhamentos/formato';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoExercicio, excluirExercicio, mensagemDeErro } from '../../api';
import { FormularioDeExercicio } from '../../components/FormularioDeExercicio/FormularioDeExercicio';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { PreviaDoExercicio } from '../../components/PreviaDoExercicio/PreviaDoExercicio';
import { VideoDoExercicio } from '../../components/VideoDoExercicio/VideoDoExercicio';
import { useClinicaAberta } from '../../contexto';
import type { DetalheDoExercicio } from '../../types';
import styles from '../detalhe.module.css';
import local from './ExercicioPage.module.css';

type Janela = 'editar' | 'excluir' | null;

/**
 * Um exercício da biblioteca, no molde dos detalhes (`MoldeDoDetalhe`, o mesmo
 * dos formulários de exercício): à esquerda o vídeo de apoio em destaque, as
 * instruções, os cuidados e os tempos; à direita, num celular, a prévia do
 * minijogo nos tempos recomendados. Quem tem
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
      <Voltar para={`/clinicas/${aberta.clinicaId}/exercicios`}>Exercícios</Voltar>

      {consulta.carregando && !e && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o exercício" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {e && (
        <>
          <CabecaDoDetalhe
            retrato={<Simbolo nome="sports_esports" tamanho={1.5} />}
            titulo={e.nome}
            chips={
              <>
                <Chip>{metadadosDe(e.minijogo)?.nome}</Chip>
                <Chip>{e.prescricoesAtivas === 0 ? 'Nenhuma prescrição ativa' : e.prescricoesAtivas === 1 ? '1 prescrição ativa' : `${e.prescricoesAtivas} prescrições ativas`}</Chip>
              </>
            }
            acoes={
              e.podeEditar && (
                <>
                  <Pilula icone="edit" onClick={() => setJanela('editar')}>
                    Editar
                  </Pilula>
                  <Pilula icone="delete" tom="perigo" onClick={() => setJanela('excluir')}>
                    Excluir
                  </Pilula>
                </>
              )
            }
          />

          <DuasColunas
            lado={
              <Celular>
                <PreviaDoExercicio key={`${e.minijogo}-${JSON.stringify([e.tempos, e.acoes])}`} minijogo={e.minijogo} tempos={e.tempos} acoes={e.acoes} formato="celular" />
              </Celular>
            }
          >
            <VideoDoExercicio nome={e.nome} video={e.video} aoAdicionar={e.podeEditar ? () => setJanela('editar') : undefined} />

            <Bloco id="instrucoes" titulo="Instruções">
              <p className={styles.texto}>{e.instrucoes}</p>
            </Bloco>

            <Bloco id="cuidados" titulo="Cuidados">
              <p className={e.cuidados ? styles.texto : styles.suave}>{e.cuidados ?? 'Nenhum cuidado registrado.'}</p>
            </Bloco>

            <Bloco id="tempos" titulo="Tempos recomendados">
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
            </Bloco>
          </DuasColunas>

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
