import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { combina } from '../../busca';
import { Convidar } from '../../components/Convidar/Convidar';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../contexto';
import { dataAbreviada } from '../../tempo';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from '../secoes.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

type Situacao = 'todos' | 'ativos' | 'desativados';
type Acompanhamento = 'qualquer' | 'com' | 'sem';
type Conta = 'qualquer' | 'com' | 'sem';

/** O chip de quem não tem conta diz em que pé está o convite (CLI-L1). */
const CONVITE: Record<string, string> = { ENVIADO: 'Convite enviado', NAO_ENVIADO: 'Sem conta', EXPIRADO: 'Convite venceu' };

/**
 * Os pacientes da clínica (CLI-12), para quem tem a permissão de pacientes: os
 * vinculados e os que ainda não têm conta (CLI-L1), cadastrados só com nome e contato.
 * Busca pelo nome e filtra pela situação do vínculo, por ter ou não acompanhamento
 * ativo (quem está sem é quem pede um novo) e por ter conta; cada um leva ao detalhe,
 * onde se gere o vínculo ou o convite.
 */
export function PacientesPage() {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.registro}`);
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<Situacao>('todos');
  const [acompanhamento, setAcompanhamento] = useState<Acompanhamento>('qualquer');
  const [conta, setConta] = useState<Conta>('qualquer');
  if (!painel) return null;
  if (!painel.pacientes) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const todos = painel.pacientes;
  const ativos = todos.filter((p) => p.ativo).length;
  const semAtivo = todos.filter((p) => p.tratamentosAtivos === 0).length;
  const semConta = todos.filter((p) => p.semConta).length;
  const achados = todos.filter(
    (p) =>
      combina(busca, p.nome) &&
      (situacao === 'todos' || p.ativo === (situacao === 'ativos')) &&
      (acompanhamento === 'qualquer' || (p.tratamentosAtivos > 0) === (acompanhamento === 'com')) &&
      (conta === 'qualquer' || p.semConta === (conta === 'sem')),
  );
  const filtrosAtivos = Number(situacao !== 'todos') + Number(acompanhamento !== 'qualquer') + Number(conta !== 'qualquer');
  const limparFiltros = () => {
    setSituacao('todos');
    setAcompanhamento('qualquer');
    setConta('qualquer');
  };

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Pacientes"
        busca={{ rotulo: 'Buscar pacientes', placeholder: 'Buscar pelo nome', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos: filtrosAtivos,
          aoLimpar: limparFiltros,
          conteudo: (
            <>
              <GrupoDeFiltro<Situacao>
                legenda="Situação"
                valor={situacao}
                aoMudar={setSituacao}
                opcoes={[
                  { id: 'todos', nome: 'Todos', n: todos.length },
                  { id: 'ativos', nome: 'Ativos', n: ativos },
                  { id: 'desativados', nome: 'Desativados', n: todos.length - ativos },
                ]}
              />
              <GrupoDeFiltro<Acompanhamento>
                legenda="Acompanhamento"
                valor={acompanhamento}
                aoMudar={setAcompanhamento}
                opcoes={[
                  { id: 'qualquer', nome: 'Qualquer' },
                  { id: 'com', nome: 'Com ativo', n: todos.length - semAtivo },
                  { id: 'sem', nome: 'Sem ativo', n: semAtivo },
                ]}
              />
              <GrupoDeFiltro<Conta>
                legenda="Conta"
                valor={conta}
                aoMudar={setConta}
                opcoes={[
                  { id: 'qualquer', nome: 'Qualquer' },
                  { id: 'com', nome: 'Com conta', n: todos.length - semConta },
                  { id: 'sem', nome: 'Sem conta', n: semConta },
                ]}
              />
            </>
          ),
        }}
      >
        <Convidar clinicaId={clinicaId} papel="PACIENTE" aoConvidar={recarregar} />
      </BarraDaAba>

      {achados.length === 0 ? (
        todos.length === 0 ? (
          <p className={styles.vazio}>Nenhum paciente vinculado ainda.</p>
        ) : (
          <SemResultado
            termo={busca}
            filtros={filtrosAtivos}
            aoLimparBusca={() => setBusca('')}
            aoLimparFiltros={limparFiltros}
          />
        )
      ) : (
        <ul ref={realce.ref} className={`${styles.tabela} ${realce.classe}`} style={{ '--modelo': '2.5rem minmax(0, 1.5fr) minmax(7rem, 0.8fr) minmax(12rem, 1fr) 8rem' } as CSSProperties}>
          <li className={styles.cabecalho} aria-hidden="true">
            <span className={styles.rotulo}>Paciente</span>
            <span className={styles.rotulo}>Desde</span>
            <span className={styles.rotulo}>Acompanhamento</span>
            <span className={styles.rotulo} data-direita>
              Situação
            </span>
          </li>
          {achados.map((p) => (
            <li key={p.vinculoId}>
              <Link to={`/clinicas/${clinicaId}/pacientes/${p.vinculoId}`} className={styles.registro}>
                <span className={styles.avatar} data-inativo={!p.ativo || undefined} aria-hidden="true">
                  <RetratoDoPaciente nome={p.nome} avatar={p.avatar} />
                </span>
                <span className={styles.principal}>
                  {p.nome}
                  <span className={`${styles.secundario} ${styles.soEstreita}`}>Desde {dataAbreviada(p.desde)}</span>
                </span>
                <span className={styles.coluna}>{dataAbreviada(p.desde)}</span>
                <span className={styles.coluna}>
                  {/* "Em acompanhamento" já diz ativo; a coluna tem a largura do texto (`--modelo`). */}
                  {p.tratamentosAtivos === 0 ? (
                    'Sem acompanhamento'
                  ) : (
                    <strong>{p.tratamentosAtivos === 1 ? 'Em acompanhamento' : `Em ${p.tratamentosAtivos} acompanhamentos`}</strong>
                  )}
                </span>
                <span className={styles.chips}>
                  {p.semConta ? (
                    <span className={styles.chip} data-tom="espera">
                      {CONVITE[p.convite ?? 'NAO_ENVIADO']}
                    </span>
                  ) : p.ativo ? (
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
