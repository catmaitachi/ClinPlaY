import { Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { iconeDoCargo, NOME_DA_PERMISSAO } from '../../cargo';
import { useClinicaAberta } from '../../contexto';
import styles from '../secoes.module.css';

/** A equipe da clínica e o cargo de cada um, para quem tem a permissão de profissionais. Leitura nesta entrega. */
export function EquipePage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.equipe) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Profissionais</h1>
        <p className={styles.resumo}>Quem atende nesta clínica e o que cada um pode fazer aqui.</p>
      </header>
      <ul className={styles.tabela}>
        {painel.equipe.map((m) => (
          <li key={m.id} className={styles.registro}>
            <Simbolo nome={iconeDoCargo(m.cargo)} tamanho={1.2} className={styles.icone} />
            <span className={styles.principal}>{m.nome}</span>
            <span className={styles.chips}>
              {m.cargo.responsavel ? (
                <span className={styles.chip} data-responsavel>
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
          </li>
        ))}
      </ul>
    </div>
  );
}
