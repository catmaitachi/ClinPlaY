import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO, situacaoDaBarra } from '../../../acompanhamentos/formato';
import { porAtencao } from '../../atencao';
import { combina } from '../../busca';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { NovoAcompanhamento } from '../../components/NovoAcompanhamento/NovoAcompanhamento';
import { LinhaDePaciente, type PainelDaLinha } from '../../components/LinhaDePaciente/LinhaDePaciente';
import { useClinicaAberta } from '../../contexto';
import type { AcompanhamentoNaClinica } from '../../types';
import { useListaComTransicao } from '../../useListaComTransicao';
import styles from './TratamentosPage.module.css';

type Escopo = 'meus' | 'equipe';
type Engajamento = 'todos' | ReturnType<typeof situacaoDaBarra>;

const ENGAJAMENTOS: ReadonlyArray<{ id: Exclude<Engajamento, 'todos'>; nome: string }> = [
  { id: 'em-dia', nome: 'Em dia' },
  { id: 'quase', nome: 'Quase em dia' },
  { id: 'atras', nome: 'Atrás do previsto' },
  { id: 'sem-dado', nome: 'Sem dado' },
];

/**
 * A tela de abertura da clínica (decisão F12): os acompanhamentos do profissional, com
 * quem pede atenção no topo e a ação do momento na própria linha. Resolvida a
 * ação, a linha desce para o bloco certo, deslizando (View Transitions; na hora
 * com menos movimento), como o exercício feito no início da paciente.
 *
 * Com a permissão de acompanhamentos, "Da equipe" mostra os acompanhamentos da
 * clínica inteira, cada um com a foto e o nome de quem conduz; a busca acha
 * também pelo profissional. O filtro de engajamento é a situação da barra.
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
  const achados = buscados.filter((a) => engajamento === 'todos' || situacaoDaBarra(a.barra) === engajamento);
  const { atencao, demais, encerrados } = porAtencao(achados);
  const contagem = (id: Engajamento) => buscados.filter((a) => situacaoDaBarra(a.barra) === id).length;

  function concluir() {
    setAberto(null);
    recarregar();
  }

  const linha = (a: AcompanhamentoNaClinica) => (
    <li key={a.id} style={{ viewTransitionName: `paciente-${a.id}` }}>
      <LinhaDePaciente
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
  );

  const bloco = (id: string, titulo: string, itens: AcompanhamentoNaClinica[]) =>
    itens.length > 0 && (
      <section className={styles.bloco} aria-labelledby={id}>
        <h2 id={id} className={styles.subtitulo}>
          {titulo}
        </h2>
        <ul className={styles.lista}>{itens.map(linha)}</ul>
      </section>
    );

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Acompanhamentos"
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
        <NovoAcompanhamento clinicaId={clinicaId} aoCriar={recarregar} />
        {painel.acompanhamentosDaEquipe && (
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
        )}
      </BarraDaAba>

      {lista.length > 0 && achados.length === 0 && (
        <p className={styles.nadaAchado}>{busca.trim() ? `Nenhum acompanhamento com “${busca.trim()}”.` : 'Nenhum acompanhamento com esse engajamento.'}</p>
      )}

      {lista.length === 0 && (
        <div className={styles.vazio}>
          <p className={styles.vazioTitulo}>{daEquipe ? 'Nenhum acompanhamento nesta clínica ainda' : 'Nenhum acompanhamento seu nesta clínica ainda'}</p>
          <p className={styles.vazioTexto}>Quando você começar um acompanhamento aqui, o paciente aparece nesta lista, com o que ele fez em casa.</p>
        </div>
      )}

      {/* Na equipe não há "sua atenção": a ação do momento é de quem conduz. */}
      {daEquipe ? (
        bloco('bloco-andamento', 'Em andamento', [...atencao, ...demais])
      ) : (
        <>
          {bloco('bloco-atencao', 'Pedem sua atenção', atencao)}
          {bloco('bloco-andamento', 'Em andamento', demais)}
        </>
      )}

      {encerrados.length > 0 && (
        // Com busca ou filtro, o encerrado achado já aparece aberto: senão ele ficaria escondido.
        <details className={styles.encerrados} open={busca || engajamento !== 'todos' ? true : undefined}>
          <summary className={styles.resumoEncerrados}>
            <Simbolo nome="expand_more" tamanho={1.2} className={styles.seta} />
            Encerrados <span className={styles.contagem}>{encerrados.length}</span>
          </summary>
          <ul className={styles.lista}>{encerrados.map(linha)}</ul>
        </details>
      )}
    </div>
  );
}
