import { Link, Navigate } from 'react-router-dom';
import { NOME_DA_PERMISSAO } from '../../cargo';
import { useClinicaAberta } from '../../contexto';
import { iniciais } from '../iniciais';
import styles from '../secoes.module.css';

/** A equipe da clínica, para quem tem a permissão de profissionais. Cada um leva ao detalhe, com permissões e vínculo. */
export function ProfissionaisPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.equipe) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Profissionais</h1>
        <p className={styles.resumo}>Quem atende nesta clínica e o que cada um pode gerir aqui.</p>
      </header>
      <ul className={styles.tabela}>
        {painel.equipe.map((m) => (
          <li key={m.vinculoId}>
            <Link to={`/clinicas/${clinicaId}/profissionais/${m.vinculoId}`} className={styles.registro}>
              <span className={styles.avatar} data-inativo={!m.ativo || undefined} aria-hidden="true">
                {iniciais(m.nome)}
              </span>
              <span className={styles.principal}>{m.nome}</span>
              <span className={styles.chips}>
                {!m.ativo ? (
                  <span className={styles.chip}>Desativado</span>
                ) : m.cargo.responsavel ? (
                  <span className={styles.chip} data-tom="ok">
                    Responsável
                  </span>
                ) : m.cargo.permissoes.length === 0 ? (
                  <span className={styles.secundario}>Sem permissões de gestão</span>
                ) : (
                  m.cargo.permissoes.map((p) => (
                    <span key={p} className={styles.chip}>
                      {NOME_DA_PERMISSAO[p]}
                    </span>
                  ))
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
