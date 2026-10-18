import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { combina } from '../../busca';
import { Convidar } from '../../components/Convidar/Convidar';
import { BarraDaAba, GrupoDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../contexto';
import { dataAbreviada } from '../../tempo';
import { quantos } from '../quantos';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from '../secoes.module.css';

type Situacao = 'todos' | 'ativos' | 'desativados';

/**
 * Os pacientes vinculados à clínica (CLI-12), para quem tem a permissão de
 * pacientes. Busca pelo nome e filtra pela situação do vínculo; cada um leva ao
 * detalhe, onde se gere o vínculo.
 */
export function PacientesPage() {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.registro}`);
  const { painel, clinicaId } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<Situacao>('todos');
  if (!painel) return null;
  if (!painel.pacientes) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const todos = painel.pacientes;
  const ativos = todos.filter((p) => p.ativo).length;
  const achados = todos.filter((p) => combina(busca, p.nome) && (situacao === 'todos' || p.ativo === (situacao === 'ativos')));

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Pacientes"
        busca={{ rotulo: 'Buscar pacientes', placeholder: 'Buscar pelo nome', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos: situacao === 'todos' ? 0 : 1,
          aoLimpar: () => setSituacao('todos'),
          conteudo: (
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
          ),
        }}
      >
        <Convidar clinicaId={clinicaId} papel="PACIENTE" />
      </BarraDaAba>

      {achados.length === 0 ? (
        <p className={styles.vazio}>{todos.length === 0 ? 'Nenhum paciente vinculado ainda.' : 'Nenhum paciente com essa busca.'}</p>
      ) : (
        <ul ref={realce.ref} className={`${styles.tabela} ${realce.classe}`} style={{ '--colunas': 3 } as CSSProperties}>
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
                <span className={styles.coluna}>Desde {dataAbreviada(p.desde)}</span>
                <span className={styles.coluna}>
                  {p.tratamentosAtivos === 0 ? 'Sem acompanhamento ativo' : <strong>{quantos(p.tratamentosAtivos, 'acompanhamento ativo', 'acompanhamentos ativos')}</strong>}
                </span>
                <span className={styles.chips}>
                  {p.ativo ? (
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
