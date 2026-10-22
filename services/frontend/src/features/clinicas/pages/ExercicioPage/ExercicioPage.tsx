import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoExercicio, excluirExercicio, mensagemDeErro } from '../../api';
import { FormularioDeExercicio } from '../../components/FormularioDeExercicio/FormularioDeExercicio';
import { Bento, CabecaDoDetalhe, Celula, Chip, NumeroGrande, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { CelularDaPrevia, DificuldadeDoExercicio, OrientacaoDoExercicio, TabelaDeTempos } from '../../components/MoldeDoExercicio/MoldeDoExercicio';
import { PreviaDoExercicio } from '../../components/PreviaDoExercicio/PreviaDoExercicio';
import { VideoDoExercicio } from '../../components/VideoDoExercicio/VideoDoExercicio';
import { useClinicaAberta } from '../../contexto';
import type { DetalheDoExercicio } from '../../types';
import styles from '../detalhe.module.css';
import local from './ExercicioPage.module.css';

type Janela = 'previa' | 'editar' | 'excluir' | null;

/**
 * Um exercício da biblioteca: a cabeça dos detalhes (`MoldeDoDetalhe`) e, embaixo,
 * o bento com as peças do molde de exercício (as mesmas das janelas de Prévia e
 * Ajustar do tratamento): o vídeo de apoio grande com os ajustes ao lado, a
 * dificuldade média por semana dos pacientes, as prescrições ativas em destaque, e
 * as instruções e os cuidados, cada um na sua célula.
 * O celular, com o minijogo nos tempos recomendados, abre pela pílula "Prévia",
 * já rodando. Quem tem a permissão de exercícios edita e
 * exclui por janelas que descem do topo.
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
            chips={<Chip>{metadadosDe(e.minijogo)?.nome}</Chip>}
            acoes={
              <>
                <Pilula icone="sports_esports" onClick={() => setJanela('previa')}>
                  Prévia
                </Pilula>
                {e.podeEditar && (
                  <>
                    <Pilula icone="edit" onClick={() => setJanela('editar')}>
                      Editar
                    </Pilula>
                    <Pilula icone="delete" tom="perigo" onClick={() => setJanela('excluir')}>
                      Excluir
                    </Pilula>
                  </>
                )}
              </>
            }
          />

          <Bento className={local.areas}>
            <Celula area="video">
              <VideoDoExercicio nome={e.nome} video={e.video} aoAdicionar={e.podeEditar ? () => setJanela('editar') : undefined} />
            </Celula>
            {/* A posição é a primeira coisa que o paciente arruma: fica ao lado do vídeo, no alto. */}
            <Celula area="posicao">
              <NumeroGrande
                icone={e.posicao?.icone ?? 'accessibility_new'}
                rotulo="Posição"
                valor={e.posicao?.nome ?? 'Sem posição'}
                detalhe={!e.posicao && e.podeEditar ? 'Escolha no Editar.' : undefined}
              />
            </Celula>
            <Celula area="ajustes" id="ajustes-do-exercicio" icone="tune" titulo="Ajustes">
              <TabelaDeTempos grupo="Tempos recomendados" tempos={e.tempos} acoes={e.acoes} intervaloDias={e.intervaloDias} />
            </Celula>
            <Celula area="dificuldade">
              <DificuldadeDoExercicio nome={e.nome} pontos={e.dificuldadePorSemana} />
            </Celula>
            <Celula area="prescricoes" destaque>
              <NumeroGrande icone="clinical_notes" rotulo={e.prescricoesAtivas === 1 ? 'Prescrição ativa' : 'Prescrições ativas'} valor={e.prescricoesAtivas} detalhe="nos acompanhamentos da clínica" />
            </Celula>
            <Celula area="instrucoes">
              <OrientacaoDoExercicio parte="instrucoes" instrucoes={e.instrucoes} cuidados={e.cuidados} />
            </Celula>
            <Celula area="cuidados">
              <OrientacaoDoExercicio parte="cuidados" instrucoes={e.instrucoes} cuidados={e.cuidados} />
            </Celula>
          </Bento>

          {/* O celular só aparece pedido, e já rodando: o toque que abriu foi o pedido. */}
          <Dialogo aberto={janela === 'previa'} titulo="Prévia" semPainel aoFechar={fechar}>
            <CelularDaPrevia>
              <PreviaDoExercicio minijogo={e.minijogo} tempos={e.tempos} acoes={e.acoes} formato="celular" jaRodando />
            </CelularDaPrevia>
          </Dialogo>

          <Dialogo aberto={janela === 'editar'} titulo="Editar o exercício" largura="largo" comLado aoFechar={fechar}>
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
