import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { combina } from '../../busca';
import { NOME_DA_PERMISSAO } from '../../cargo';
import { Convidar } from '../../components/Convidar/Convidar';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { useClinicaAberta } from '../../contexto';
import { dataAbreviada } from '../../tempo';
import type { MembroDaEquipe, Permissao } from '../../types';
import { iniciais } from '../iniciais';
import { quantos } from '../quantos';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from '../secoes.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

type Situacao = 'todos' | 'ativos' | 'desativados';
type Gere = 'qualquer' | 'responsavel' | Permissao;

const gere = (m: MembroDaEquipe, g: Gere) => g === 'qualquer' || m.cargo.responsavel || (g !== 'responsavel' && m.cargo.permissoes.includes(g));

/**
 * A equipe da clínica, para quem tem a permissão de profissionais. Busca pelo
 * nome ou pela permissão ("agenda" acha quem gere a agenda) e filtra pela
 * situação e pelo que a pessoa gere; cada um leva ao detalhe, com permissões e
 * vínculo.
 */
export function ProfissionaisPage() {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.registro}`);
  const { painel, clinicaId } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<Situacao>('todos');
  const [filtroGere, setFiltroGere] = useState<Gere>('qualquer');
  if (!painel) return null;
  if (!painel.equipe) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const equipe = painel.equipe;
  const ativos = equipe.filter((m) => m.ativo).length;
  const permissoes = (Object.keys(NOME_DA_PERMISSAO) as Permissao[]).filter((p) => equipe.some((m) => !m.cargo.responsavel && m.cargo.permissoes.includes(p)));
  const achados = equipe.filter(
    (m) =>
      combina(busca, m.nome, m.cargo.responsavel ? 'Responsável' : '', ...m.cargo.permissoes.map((p) => NOME_DA_PERMISSAO[p])) &&
      (situacao === 'todos' || m.ativo === (situacao === 'ativos')) &&
      gere(m, filtroGere),
  );

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Profissionais"
        busca={{ rotulo: 'Buscar profissionais', placeholder: 'Buscar pelo nome ou permissão', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos: Number(situacao !== 'todos') + Number(filtroGere !== 'qualquer'),
          aoLimpar: () => {
            setSituacao('todos');
            setFiltroGere('qualquer');
          },
          conteudo: (
            <>
              <GrupoDeFiltro<Situacao>
                legenda="Situação"
                valor={situacao}
                aoMudar={setSituacao}
                opcoes={[
                  { id: 'todos', nome: 'Todos', n: equipe.length },
                  { id: 'ativos', nome: 'Ativos', n: ativos },
                  { id: 'desativados', nome: 'Desativados', n: equipe.length - ativos },
                ]}
              />
              <GrupoDeFiltro<Gere>
                legenda="Gere"
                valor={filtroGere}
                aoMudar={setFiltroGere}
                opcoes={[
                  { id: 'qualquer', nome: 'Qualquer' },
                  { id: 'responsavel', nome: 'Responsável' },
                  ...permissoes.map((p) => ({ id: p, nome: NOME_DA_PERMISSAO[p] })),
                ]}
              />
            </>
          ),
        }}
      >
        <Convidar clinicaId={clinicaId} papel="PROFISSIONAL" />
      </BarraDaAba>

      {achados.length === 0 ? (
        <SemResultado
          termo={busca}
          filtros={Number(situacao !== 'todos') + Number(filtroGere !== 'qualquer')}
          aoLimparBusca={() => setBusca('')}
          aoLimparFiltros={() => {
            setSituacao('todos');
            setFiltroGere('qualquer');
          }}
        />
      ) : (
        // As mesmas colunas e a mesma grade de Pacientes (pedido do Lucas, 20/10/2026): o
        // cargo e as permissões ficam no detalhe do profissional.
        <ul
          ref={realce.ref}
          className={`${styles.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.5fr) minmax(7rem, 0.8fr) minmax(12rem, 1fr) 8rem' } as CSSProperties}
        >
          <li className={styles.cabecalho} aria-hidden="true">
            <span className={styles.rotulo}>Profissional</span>
            <span className={styles.rotulo}>Desde</span>
            <span className={styles.rotulo}>Acompanhamentos</span>
            <span className={styles.rotulo} data-direita>
              Situação
            </span>
          </li>
          {achados.map((m) => (
            <li key={m.vinculoId}>
              <Link to={`/clinicas/${clinicaId}/profissionais/${m.vinculoId}`} className={styles.registro}>
                <span className={styles.avatar} data-inativo={!m.ativo || undefined} aria-hidden="true">
                  {iniciais(m.nome)}
                </span>
                <span className={styles.principal}>
                  {m.nome}
                  <span className={`${styles.secundario} ${styles.soEstreita}`}>Desde {dataAbreviada(m.desde)}</span>
                </span>
                <span className={styles.coluna}>{dataAbreviada(m.desde)}</span>
                <span className={styles.coluna}>
                  {m.tratamentosAtivos === 0 ? 'Nenhum ativo' : <strong>{quantos(m.tratamentosAtivos, 'ativo', 'ativos')}</strong>}
                </span>
                <span className={styles.chips}>
                  {m.ativo ? (
                    <span className={styles.chip} data-tom="ok">
                      Ativo
                    </span>
                  ) : (
                    <span className={styles.chip}>Desativado</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
