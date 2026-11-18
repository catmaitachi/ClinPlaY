import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO, situacaoDaAdesao } from '../../../acompanhamentos/formato';
import { combina } from '../../busca';
import type { PainelDaLinha } from '../../components/AcaoDoAcompanhamento/AcaoDoAcompanhamento';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { FichaDaSemana } from '../../components/FichaDaSemana/FichaDaSemana';
import { ListaSimplificada } from '../../components/ListaSimplificada/ListaSimplificada';
import { NovoAcompanhamento } from '../../components/NovoAcompanhamento/NovoAcompanhamento';
import { useClinicaAberta } from '../../contexto';
import { porSemana } from '../../semana';
import { useListaComTransicao } from '../../useListaComTransicao';
import styles from './TratamentosPage.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

type Escopo = 'meus' | 'equipe';
type Engajamento = 'todos' | 'alto' | 'baixo' | 'sem-dado';

const ENGAJAMENTOS: ReadonlyArray<{ id: Exclude<Engajamento, 'todos'>; nome: string }> = [
  { id: 'alto', nome: 'Engajamento alto' },
  { id: 'baixo', nome: 'Engajamento baixo' },
  { id: 'sem-dado', nome: 'Sem dados' },
];

/** Baixo é o atrasado da adesão de 7 dias; alto é quem está em dia ou quase; sem dados é quem ainda não tem o que medir. */
function nivelDeEngajamento(adesao: Parameters<typeof situacaoDaAdesao>[0]): Exclude<Engajamento, 'todos'> {
  const s = situacaoDaAdesao(adesao);
  return s === 'atras' ? 'baixo' : s === 'sem-dado' ? 'sem-dado' : 'alto';
}

/**
 * A tela de abertura da clínica (decisão F12): os acompanhamentos do profissional,
 * organizados pela próxima consulta (pedido do Lucas, 20/10/2026; escolhido num ensaio de seis layouts). Em
 * destaque, as consultas desta semana, cada uma numa ficha com o gráfico de
 * engajamento do tratamento e a ação do momento; depois, em lista simplificada, quem
 * está sem consulta marcada, o que vem mais adiante e os encerrados. Resolvida uma
 * ação, a ficha muda de lugar deslizando (View Transitions; na hora com menos
 * movimento).
 *
 * Com a permissão de acompanhamentos, "Da equipe" mostra os acompanhamentos da
 * clínica inteira, com quem conduz ao lado do título; a busca acha também pelo
 * profissional. O filtro de engajamento é alto, baixo ou sem dados, lido da adesão dos últimos 7 dias.
 */
export function TratamentosPage() {
  const { painel, carregando, erro, recarregar, clinicaId } = useClinicaAberta();
  const [aberto, setAberto] = useState<{ id: string; painel: PainelDaLinha } | null>(null);
  const [busca, setBusca] = useState('');
  const [escopo, setEscopo] = useState<Escopo>('meus');
  const [engajamento, setEngajamento] = useState<Engajamento>('todos');
  const daEquipe = escopo === 'equipe' && Boolean(painel?.acompanhamentosDaEquipe);
  const lista = useListaComTransicao((daEquipe ? painel?.acompanhamentosDaEquipe : painel?.meusAcompanhamentos) ?? null, (a) => a.id);
  const hoje = hojeISO();

  if (carregando) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os acompanhamentos" />;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel || !lista) return null;

  const buscados = lista.filter((a) => combina(busca, a.paciente.nome, a.titulo, a.profissional.nome));
  const achados = buscados.filter((a) => engajamento === 'todos' || nivelDeEngajamento(a.adesao) === engajamento);
  const { daSemana, semConsulta, adiante, encerrados } = porSemana(achados, hoje);
  const contagem = (id: Engajamento) => buscados.filter((a) => nivelDeEngajamento(a.adesao) === id).length;
  const emCurso = daSemana.length + semConsulta.length + adiante.length;

  function concluir() {
    setAberto(null);
    recarregar();
  }

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Acompanhamentos"
        contexto={
          painel.acompanhamentosDaEquipe && (
            <Segmentado<Escopo>
              legenda="Acompanhamentos"
              legendaOculta
              valor={escopo}
              opcoes={[
                { value: 'meus', label: 'Meus' },
                { value: 'equipe', label: 'Da equipe' },
              ]}
              onMudar={(novo) => {
                setAberto(null);
                setEscopo(novo);
              }}
              compacto
            />
          )
        }
        busca={
          lista.length > 0
            ? { rotulo: 'Buscar acompanhamentos', placeholder: daEquipe ? 'Paciente ou profissional' : 'Paciente ou acompanhamento', valor: busca, aoMudar: setBusca }
            : undefined
        }
        filtros={
          lista.length > 0
            ? {
                ativos: Number(engajamento !== 'todos'),
                aoLimpar: () => setEngajamento('todos'),
                conteudo: (
                  <GrupoDeFiltro<Engajamento>
                    legenda="Engajamento"
                    valor={engajamento}
                    aoMudar={setEngajamento}
                    opcoes={[{ id: 'todos' as const, nome: 'Todos', n: buscados.length }, ...ENGAJAMENTOS.map((e) => ({ ...e, n: contagem(e.id) }))].filter(
                      (e) => e.id === 'todos' || e.n > 0 || e.id === engajamento,
                    )}
                  />
                ),
              }
            : undefined
        }
      >
        {/* A lista da equipe só vem com a permissão de acompanhamentos, a mesma que cria em nome de outro. */}
        <NovoAcompanhamento clinicaId={clinicaId} aoCriar={recarregar} emNomeDeOutro={Boolean(painel.acompanhamentosDaEquipe)} />
      </BarraDaAba>

      {lista.length > 0 && achados.length === 0 && (
        <SemResultado
          termo={busca}
          filtros={Number(engajamento !== 'todos')}
          aoLimparBusca={() => setBusca('')}
          aoLimparFiltros={() => setEngajamento('todos')}
          dica={busca.trim() ? (daEquipe ? 'Busque pelo paciente, pelo acompanhamento ou por quem conduz.' : 'Busque pelo paciente ou pelo nome do acompanhamento.') : undefined}
        />
      )}

      {lista.length === 0 && (
        <div className={styles.vazio}>
          <p className={styles.vazioTitulo}>{daEquipe ? 'Nenhum acompanhamento nesta clínica ainda' : 'Nenhum acompanhamento seu nesta clínica ainda'}</p>
          <p className={styles.vazioTexto}>Quando você começar um acompanhamento aqui, o paciente aparece nesta lista, com o que ele fez em casa.</p>
        </div>
      )}

      {/* A semana manda na tela: o título dela é maior que o das outras seções. */}
      {emCurso > 0 && (
        <section className={styles.secao} aria-labelledby="secao-semana">
          <h2 id="secao-semana" className={styles.tituloDaSemana}>
            Esta semana <span className={styles.contagem}>{daSemana.length}</span>
          </h2>
          {daSemana.length === 0 ? (
            <p className={styles.semanaVazia}>Nenhuma consulta nos próximos sete dias.</p>
          ) : (
            <ul className={styles.fichas}>
              {daSemana.map((a) => (
                <li key={a.id} style={{ viewTransitionName: `paciente-${a.id}` }}>
                  <FichaDaSemana
                    a={a}
                    clinicaId={clinicaId}
                    hoje={hoje}
                    daEquipe={daEquipe}
                    aberto={aberto?.id === a.id ? aberto.painel : null}
                    aoAbrir={(p) => setAberto(p ? { id: a.id, painel: p } : null)}
                    aoConcluir={concluir}
                    aoAtualizar={recarregar}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {semConsulta.length > 0 && (
        <section className={styles.secaoDeLista} aria-labelledby="secao-sem-consulta">
          <h2 id="secao-sem-consulta" className={styles.subtitulo}>
            <Simbolo nome="event_busy" tamanho={1.1} className={styles.iconeSemConsulta} />
            Sem consulta marcada <span className={styles.contagem}>{semConsulta.length}</span>
          </h2>
          <ListaSimplificada itens={semConsulta} clinicaId={clinicaId} daEquipe={daEquipe} rotuloId="secao-sem-consulta" />
        </section>
      )}

      {adiante.length > 0 && (
        <section className={styles.secaoDeLista} aria-labelledby="secao-adiante">
          <h2 id="secao-adiante" className={styles.subtitulo}>
            <Simbolo nome="event_upcoming" tamanho={1.1} className={styles.iconeAdiante} />
            Mais adiante <span className={styles.contagem}>{adiante.length}</span>
          </h2>
          <ListaSimplificada itens={adiante} clinicaId={clinicaId} daEquipe={daEquipe} rotuloId="secao-adiante" />
        </section>
      )}

      {encerrados.length > 0 && (
        // Com busca ou filtro, o encerrado achado já aparece aberto: senão ele ficaria escondido.
        <details className={styles.encerrados} open={busca || engajamento !== 'todos' ? true : undefined}>
          <summary className={styles.subtitulo} id="secao-encerrados">
            <Simbolo nome="expand_more" tamanho={1.1} className={styles.seta} />
            Encerrados <span className={styles.contagem}>{encerrados.length}</span>
          </summary>
          <ListaSimplificada itens={encerrados} clinicaId={clinicaId} daEquipe={daEquipe} rotuloId="secao-encerrados" encerrados />
        </details>
      )}
    </div>
  );
}
