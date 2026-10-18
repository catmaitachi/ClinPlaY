import { Link, Navigate } from 'react-router-dom';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta } from '../../tempo';
import { iniciais } from '../iniciais';
import styles from '../secoes.module.css';

/**
 * Os pacientes vinculados à clínica (CLI-12), para quem tem a permissão de
 * pacientes. Nos moldes da lista de profissionais: cada um leva ao detalhe, onde
 * se gere o vínculo.
 */
export function PacientesPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.pacientes) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const ativos = painel.pacientes.filter((p) => p.ativo).length;

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Pacientes</h1>
        <p className={styles.resumo}>{ativos === 1 ? '1 paciente ativo na clínica.' : `${ativos} pacientes ativos na clínica.`}</p>
      </header>
      <ul className={styles.tabela}>
        {painel.pacientes.map((p) => (
          <li key={p.vinculoId}>
            <Link to={`/clinicas/${clinicaId}/pacientes/${p.vinculoId}`} className={styles.registro}>
              <span className={styles.avatar} data-inativo={!p.ativo || undefined} aria-hidden="true">
                {iniciais(p.nome)}
              </span>
              <span className={styles.principal}>
                {p.nome}
                <span className={styles.secundario}>Desde {dataCompleta(p.desde)}</span>
              </span>
              <span className={styles.chips}>
                {!p.ativo ? (
                  <span className={styles.chip}>Desativado</span>
                ) : (
                  <span className={styles.secundario}>
                    {p.tratamentosAtivos === 0 ? 'Sem tratamento ativo' : p.tratamentosAtivos === 1 ? '1 tratamento ativo' : `${p.tratamentosAtivos} tratamentos ativos`}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
