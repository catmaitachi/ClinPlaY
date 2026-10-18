import { Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { quandoFoi } from '../../tempo';
import { useClinicaAberta } from '../../contexto';
import styles from '../secoes.module.css';

/** O histórico de eventos da clínica (CLI-14), para o responsável e quem tem alguma permissão de gestão. */
export function HistoricoPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.historico) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const agora = new Date();
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Histórico</h1>
        <p className={styles.resumo}>O que mudou na clínica, do mais recente ao mais antigo.</p>
      </header>
      {painel.historico.length === 0 ? (
        <p className={styles.vazio}>Nada registrado ainda.</p>
      ) : (
        <ol className={styles.tabela}>
          {painel.historico.map((h) => (
            <li key={h.id} className={styles.registro}>
              <Simbolo nome="history" tamanho={1.2} className={styles.icone} />
              <span className={styles.principal}>
                <span>
                  <strong>{h.autor.nome}</strong> {h.acao} {h.alvo?.nome}
                </span>
              </span>
              <span className={styles.secundario}>{quandoFoi(h.quando, agora)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
