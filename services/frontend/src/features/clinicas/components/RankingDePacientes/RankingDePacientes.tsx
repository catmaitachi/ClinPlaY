import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { useConsulta } from '../../../../hooks/useConsulta';
import type { Pagina } from '../../../pagamentos/types';
import { caminhoDoRanking, mensagemDeErro } from '../../api';
import type { PacienteNoRanking, PeriodoDoRanking } from '../../types';
import { Reserva } from '../MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../RetratoDoPaciente/RetratoDoPaciente';
import styles from './RankingDePacientes.module.css';

const POR_PAGINA = 10;

const PERIODOS = [
  { value: 'SETE_DIAS', label: '7 dias' },
  { value: 'TRINTA_DIAS', label: '30 dias' },
  { value: 'SEMPRE', label: 'Desde sempre' },
] as const satisfies ReadonlyArray<{ value: PeriodoDoRanking; label: string }>;

/**
 * Os pacientes mais ativos da clínica (RF36, issue #75): todos os pacientes, do que mais fez
 * os exercícios no período para o que menos fez. Só o responsável vê; quem decide é o
 * servidor, e a página só não monta a célula para os outros.
 *
 * O período abre em 30 dias e a escolha volta à primeira página: continuar na terceira depois
 * de trocar o período mostraria o meio de uma lista cujo topo a pessoa ainda não viu. A
 * posição vem do servidor, contada sobre a lista inteira, então ela não recomeça a cada
 * página e o empate divide a posição (1, 2, 2, 4).
 *
 * Quem fez zero fica no fim, e fica de propósito: a ponta de baixo é a resposta a "quem
 * sumiu", que é o que o dono faz com essa lista.
 */
export function RankingDePacientes({ clinicaId }: { clinicaId: string }) {
  const [periodo, setPeriodo] = useState<PeriodoDoRanking>('TRINTA_DIAS');
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta<Pagina<PacienteNoRanking>>(caminhoDoRanking(clinicaId, periodo, pagina - 1, POR_PAGINA), mensagemDeErro);
  const r = consulta.dados;

  function mudarPeriodo(novo: PeriodoDoRanking) {
    setPeriodo(novo);
    setPagina(1);
  }

  return (
    <div className={styles.ranking}>
      <Segmentado legenda="Período do ranking" legendaOculta compacto valor={periodo} opcoes={PERIODOS} onMudar={mudarPeriodo} />
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
      {!r && !consulta.erro && <Reserva altura="12rem" rotulo="Carregando o ranking" />}
      {r && r.total === 0 && <p className={styles.vazio}>A clínica ainda não tem pacientes.</p>}
      {r && r.total > 0 && (
        <>
          <ol className={styles.lista}>
            {r.itens.map((p) => (
              <li key={p.vinculoId} className={styles.linha} data-zero={p.execucoes === 0 || undefined}>
                <span className={styles.posicao} aria-label={`${p.posicao}º lugar`}>
                  {p.posicao}º
                </span>
                <span className={styles.retrato} aria-hidden="true">
                  <RetratoDoPaciente nome={p.nome} avatar={p.avatar} />
                </span>
                <Link className={styles.nome} to={`/clinicas/${clinicaId}/pacientes/${p.vinculoId}`}>
                  {p.nome}
                </Link>
                <span className={styles.vezes}>{vezes(p.execucoes)}</span>
              </li>
            ))}
          </ol>
          {r.total > POR_PAGINA && (
            <Paginacao
              pagina={pagina}
              totalPaginas={Math.ceil(r.total / POR_PAGINA)}
              total={r.total}
              porPagina={POR_PAGINA}
              unidade="pacientes"
              onMudar={setPagina}
            />
          )}
        </>
      )}
    </div>
  );
}

function vezes(n: number): string {
  if (n === 0) return 'nenhuma vez';
  return n === 1 ? '1 vez' : `${n.toLocaleString('pt-BR')} vezes`;
}
