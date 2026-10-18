import { Navigate } from 'react-router-dom';
import { useClinicaAberta } from '../../contexto';
import styles from '../secoes.module.css';

/** Os dados da clínica (CLI-04), para quem cuida dela. A edição chega com o backend do módulo (plano 03). */
export function DadosDaClinicaPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.dados) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const { clinica, dados } = painel;
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>{clinica.nome}</h1>
        <p className={styles.resumo}>Os dados da clínica.</p>
      </header>
      <dl className={styles.ficha}>
        <div>
          <dt>Especialidade</dt>
          <dd>{clinica.especialidade}</dd>
        </div>
        <div>
          <dt>Cidade</dt>
          <dd>
            {clinica.cidade}, {clinica.uf}
          </dd>
        </div>
        <div>
          <dt>CNPJ</dt>
          <dd>{dados.cnpj}</dd>
        </div>
        <div>
          <dt>Tag</dt>
          <dd>@{dados.tag}</dd>
        </div>
        <div>
          <dt>Na busca de clínicas</dt>
          <dd>{dados.publica ? 'Aparece' : 'Não aparece'}</dd>
        </div>
      </dl>
    </div>
  );
}
