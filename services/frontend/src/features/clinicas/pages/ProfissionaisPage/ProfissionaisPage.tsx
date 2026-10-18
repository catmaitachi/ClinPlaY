import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { combina } from '../../busca';
import { NOME_DA_PERMISSAO } from '../../cargo';
import { useClinicaAberta } from '../../contexto';
import { dataAbreviada } from '../../tempo';
import { iniciais } from '../iniciais';
import { quantos } from '../quantos';
import styles from '../secoes.module.css';

/**
 * A equipe da clínica, para quem tem a permissão de profissionais. Busca pelo
 * nome ou pela permissão ("agenda" acha quem gere a agenda); cada um leva ao
 * detalhe, com permissões e vínculo.
 */
export function ProfissionaisPage() {
  const { painel, clinicaId } = useClinicaAberta();
  const [busca, setBusca] = useState('');
  if (!painel) return null;
  if (!painel.equipe) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const achados = painel.equipe.filter((m) =>
    combina(busca, m.nome, m.cargo.responsavel ? 'Responsável' : '', ...m.cargo.permissoes.map((p) => NOME_DA_PERMISSAO[p])),
  );

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecaComBusca}>
        <div className={styles.cabeca}>
          <h1 className={styles.titulo}>Profissionais</h1>
          <p className={styles.resumo}>Quem atende nesta clínica e o que cada um pode gerir aqui.</p>
        </div>
        <CampoDeBusca rotulo="Buscar profissionais" placeholder="Buscar pelo nome ou permissão" valor={busca} aoMudar={setBusca} className={styles.busca} />
      </header>

      {achados.length === 0 ? (
        <p className={styles.vazio}>Nenhum profissional com “{busca.trim()}”.</p>
      ) : (
        <ul className={styles.tabela} style={{ '--colunas': 3 } as CSSProperties}>
          {achados.map((m) => (
            <li key={m.vinculoId}>
              <Link to={`/clinicas/${clinicaId}/profissionais/${m.vinculoId}`} className={styles.registro}>
                <span className={styles.avatar} data-inativo={!m.ativo || undefined} aria-hidden="true">
                  {iniciais(m.nome)}
                </span>
                <span className={styles.principal}>
                  {m.nome}
                  <span className={styles.secundario}>Desde {dataAbreviada(m.desde)}</span>
                </span>
                <span className={styles.coluna}>
                  {m.tratamentosAtivos === 0 ? 'Sem tratamento ativo' : <strong>{quantos(m.tratamentosAtivos, 'tratamento ativo', 'tratamentos ativos')}</strong>}
                </span>
                <span className={styles.coluna}>
                  {m.cargo.responsavel ? 'Gere tudo' : m.cargo.permissoes.length === 0 ? 'Sem permissões de gestão' : quantos(m.cargo.permissoes.length, 'permissão', 'permissões')}
                </span>
                <span className={styles.chips}>
                  {!m.ativo ? (
                    <span className={styles.chip}>Desativado</span>
                  ) : m.cargo.responsavel ? (
                    <span className={styles.chip} data-tom="ok">
                      Responsável
                    </span>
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
      )}
    </div>
  );
}
