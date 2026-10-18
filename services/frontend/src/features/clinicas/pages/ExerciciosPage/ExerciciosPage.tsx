import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { intervaloPorExtenso, resumoDaConfig } from '../../../acompanhamentos/formato';
import { metadadosDe } from '../../../minijogo/catalogo';
import { combina } from '../../busca';
import { useClinicaAberta } from '../../contexto';
import { quantos } from '../quantos';
import styles from '../secoes.module.css';

/**
 * A biblioteca de exercícios da clínica, para quem tem a permissão (plano 06).
 * Busca pelo nome ou pelo minijogo; cada um leva ao detalhe, com a prévia.
 */
export function ExerciciosPage() {
  const { painel, clinicaId } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  if (!painel) return null;
  if (!painel.exercicios) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const achados = painel.exercicios.filter((e) => combina(busca, e.nome, metadadosDe(e.minijogo)?.nome));

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecaComBusca}>
        <div className={styles.cabeca}>
          <h1 className={styles.titulo}>Exercícios</h1>
          <p className={styles.resumo}>{quantos(painel.exercicios.length, 'exercício', 'exercícios')} na biblioteca da clínica.</p>
        </div>
        <CampoDeBusca rotulo="Buscar exercícios" placeholder="Buscar pelo nome ou minijogo" valor={busca} aoMudar={setBusca} className={styles.busca} />
      </header>

      {achados.length === 0 ? (
        <p className={styles.vazio}>{busca ? `Nenhum exercício com “${busca.trim()}”.` : 'A biblioteca ainda está vazia.'}</p>
      ) : (
        <ul className={styles.tabela} style={{ '--colunas': 3 } as CSSProperties}>
          {achados.map((e) => (
            <li key={e.id}>
              <Link to={`/clinicas/${clinicaId}/exercicios/${e.id}`} className={styles.registro}>
                <span className={styles.avatar} aria-hidden="true">
                  <Simbolo nome="sports_esports" tamanho={1.2} />
                </span>
                <span className={styles.principal}>
                  {e.nome}
                  <span className={styles.secundario}>{metadadosDe(e.minijogo)?.nome}</span>
                </span>
                <span className={styles.coluna}>{resumoDaConfig(e.tempos)}</span>
                <span className={styles.coluna}>{intervaloPorExtenso(e.intervaloDias)}</span>
                <span className={styles.chips}>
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
