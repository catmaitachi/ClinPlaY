import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { combina } from '../../busca';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { NovoExercicio } from '../../components/NovoExercicio/NovoExercicio';
import { useClinicaAberta } from '../../contexto';
import { quantos } from '../quantos';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from '../secoes.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

/**
 * A biblioteca de exercícios da clínica, para quem tem a permissão (plano 06).
 * Busca pelo nome ou pelo minijogo e filtra pelo minijogo; "Novo" cria um na
 * janela larga, e cada um leva ao detalhe, onde se edita e exclui.
 */
export function ExerciciosPage() {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.registro}`);
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  const [minijogo, setMinijogo] = useState('todos');
  /* Vinculado a acompanhamento = prescrito em algum acompanhamento ativo (`prescricoesAtivas`). */
  const [vinculo, setVinculo] = useState<'qualquer' | 'com' | 'sem'>('qualquer');
  if (!painel) return null;
  if (!painel.exercicios) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const biblioteca = painel.exercicios;
  const jogos = [...new Set(biblioteca.map((e) => e.minijogo as string))];
  const emUso = biblioteca.filter((e) => e.prescricoesAtivas > 0).length;
  const achados = biblioteca.filter(
    (e) =>
      combina(busca, e.nome, metadadosDe(e.minijogo)?.nome) &&
      (minijogo === 'todos' || e.minijogo === minijogo) &&
      (vinculo === 'qualquer' || (e.prescricoesAtivas > 0) === (vinculo === 'com')),
  );

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Exercícios"
        busca={{ rotulo: 'Buscar exercícios', placeholder: 'Buscar pelo nome ou minijogo', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos: Number(minijogo !== 'todos') + Number(vinculo !== 'qualquer'),
          aoLimpar: () => {
            setMinijogo('todos');
            setVinculo('qualquer');
          },
          conteudo: (
            <>
              <GrupoDeFiltro<'qualquer' | 'com' | 'sem'>
                legenda="Acompanhamento"
                valor={vinculo}
                aoMudar={setVinculo}
                opcoes={[
                  { id: 'qualquer', nome: 'Qualquer' },
                  { id: 'com', nome: 'Com acompanhamento', n: emUso },
                  { id: 'sem', nome: 'Sem acompanhamento', n: biblioteca.length - emUso },
                ]}
              />
              {jogos.length > 1 && (
                <GrupoDeFiltro
                  legenda="Minijogo"
                  valor={minijogo}
                  aoMudar={setMinijogo}
                  opcoes={[
                    { id: 'todos', nome: 'Todos', n: biblioteca.length },
                    ...jogos.map((j) => ({ id: j, nome: metadadosDe(j)?.nome ?? j, n: biblioteca.filter((e) => e.minijogo === j).length })),
                  ]}
                />
              )}
            </>
          ),
        }}
      >
        <NovoExercicio clinicaId={clinicaId} aoCriar={recarregar} />
      </BarraDaAba>

      {achados.length === 0 ? (
        biblioteca.length === 0 ? (
          <p className={styles.vazio}>A biblioteca ainda está vazia.</p>
        ) : (
          <SemResultado
            termo={busca}
            filtros={Number(minijogo !== 'todos') + Number(vinculo !== 'qualquer')}
            aoLimparBusca={() => setBusca('')}
            aoLimparFiltros={() => {
              setMinijogo('todos');
              setVinculo('qualquer');
            }}
          />
        )
      ) : (
        // Só o minijogo e as prescrições (pedido do Lucas, 20/10/2026): séries e intervalo
        // ficam no detalhe do exercício.
        <ul
          ref={realce.ref}
          className={`${styles.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(8rem, 1fr) minmax(9rem, 1fr)' } as CSSProperties}
        >
          <li className={styles.cabecalho} aria-hidden="true">
            <span className={styles.rotulo}>Exercício</span>
            <span className={styles.rotulo}>Minijogo</span>
            <span className={styles.rotulo}>Prescrições</span>
          </li>
          {achados.map((e) => (
            <li key={e.id}>
              <Link to={`/clinicas/${clinicaId}/exercicios/${e.id}`} className={styles.registro}>
                <span className={styles.avatar} aria-hidden="true">
                  <Simbolo nome="sports_esports" tamanho={1.2} />
                </span>
                <span className={styles.principal}>
                  {e.nome}
                  <span className={`${styles.secundario} ${styles.soEstreita}`}>{metadadosDe(e.minijogo)?.nome}</span>
                </span>
                <span className={styles.coluna}>{metadadosDe(e.minijogo)?.nome}</span>
                <span className={styles.coluna}>
                  {e.prescricoesAtivas === 0 ? 'Nenhuma ativa' : <strong>{quantos(e.prescricoesAtivas, 'ativa', 'ativas')}</strong>}
                </span>
                {/* Estreita, sem o cabeçalho, o número precisa dizer do que é. */}
                <span className={`${styles.chips} ${styles.soEstreita}`}>
                  <span className={styles.secundario}>
                    {e.prescricoesAtivas === 0 ? 'Nenhuma prescrição ativa' : quantos(e.prescricoesAtivas, 'prescrição ativa', 'prescrições ativas')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
