import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { combina } from '../../busca';
import { useClinicaAberta } from '../../contexto';
import { dataAbreviada } from '../../tempo';
import { iniciais } from '../iniciais';
import { quantos } from '../quantos';
import styles from '../secoes.module.css';

/**
 * Os pacientes vinculados à clínica (CLI-12), para quem tem a permissão de
 * pacientes. Nos moldes da lista de profissionais: busca pelo nome, e cada um
 * leva ao detalhe, onde se gere o vínculo.
 */
export function PacientesPage() {
  const { painel, clinicaId } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  if (!painel) return null;
  if (!painel.pacientes) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const ativos = painel.pacientes.filter((p) => p.ativo).length;
  const achados = painel.pacientes.filter((p) => combina(busca, p.nome));

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecaComBusca}>
        <div className={styles.cabeca}>
          <h1 className={styles.titulo}>Pacientes</h1>
          <p className={styles.resumo}>{quantos(ativos, 'paciente ativo', 'pacientes ativos')} na clínica.</p>
        </div>
        <CampoDeBusca rotulo="Buscar pacientes" placeholder="Buscar pelo nome" valor={busca} aoMudar={setBusca} className={styles.busca} />
      </header>

      {achados.length === 0 ? (
        <p className={styles.vazio}>{busca ? `Nenhum paciente com “${busca.trim()}”.` : 'Nenhum paciente vinculado ainda.'}</p>
      ) : (
        <ul className={styles.tabela} style={{ '--colunas': 3 } as CSSProperties}>
          {achados.map((p) => (
            <li key={p.vinculoId}>
              <Link to={`/clinicas/${clinicaId}/pacientes/${p.vinculoId}`} className={styles.registro}>
                <span className={styles.avatar} data-inativo={!p.ativo || undefined} aria-hidden="true">
                  {iniciais(p.nome)}
                </span>
                <span className={styles.principal}>
                  {p.nome}
                  <span className={`${styles.secundario} ${styles.soEstreita}`}>Desde {dataAbreviada(p.desde)}</span>
                </span>
                <span className={styles.coluna}>Desde {dataAbreviada(p.desde)}</span>
                <span className={styles.coluna}>
                  {p.tratamentosAtivos === 0 ? 'Sem tratamento ativo' : <strong>{quantos(p.tratamentosAtivos, 'tratamento ativo', 'tratamentos ativos')}</strong>}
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
