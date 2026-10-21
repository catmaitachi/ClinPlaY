import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoDasEstatisticas, mensagemDeErro } from '../../api';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import type { EstatisticasDaClinica } from '../../types';
import styles from '../detalhe.module.css';
import proprio from './EstatisticasPage.module.css';

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const DIA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });

/**
 * As estatísticas da clínica (RF22), para quem tem a permissão de clínica: o tamanho
 * dela hoje, o andamento dos acompanhamentos, quem atende quantos e os inícios dos
 * últimos doze meses. Contadas pelo servidor a cada abertura; a tela não soma nada.
 * Veio do Lucas Aguiar (repositório da disciplina), no molde dos detalhes do painel.
 */
export function EstatisticasPage() {
  const { painel, clinicaId } = useClinicaAberta();
  const consulta = useConsulta<EstatisticasDaClinica>(caminhoDasEstatisticas(clinicaId), mensagemDeErro);
  if (!painel) return null;
  if (!painel.dados) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const e = consulta.dados;

  return (
    <div className={styles.pagina}>
      <CabecaDoDetalhe
        retrato={<Simbolo nome="monitoring" tamanho={1.5} />}
        titulo="Estatísticas"
        chips={e && <Chip>Contadas hoje, {DIA.format(new Date(`${e.referencia}T12:00:00`))}</Chip>}
      />

      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
      {consulta.carregando && !e && <div className={proprio.esqueleto} aria-busy="true" aria-label="Carregando" />}

      {e && (
        <DuasColunas
          lado={
            <Ficha
              titulo="A clínica"
              icone="domain"
              itens={[
                { rotulo: 'Pacientes', valor: `${e.pacientes.total}, ${e.pacientes.emAcompanhamento} em acompanhamento` },
                { rotulo: 'Equipe', valor: `${e.equipe.total}, ${e.equipe.atendendo} atendendo` },
                ...(e.pacientes.pedidosPendentes !== null ? [{ rotulo: 'Pedidos de pacientes', valor: String(e.pacientes.pedidosPendentes) }] : []),
                ...(e.equipe.pedidosPendentes !== null ? [{ rotulo: 'Pedidos da equipe', valor: String(e.equipe.pedidosPendentes) }] : []),
                { rotulo: 'Exercícios', valor: String(e.exercicios.publicados) },
              ]}
            />
          }
        >
          <Bloco id="estatisticas-acompanhamentos" icone="clinical_notes" titulo="Acompanhamentos">
            <ul className={styles.lista}>
              {numeros(e).map((n) => (
                <li key={n.rotulo}>
                  <div className={`${styles.item} ${proprio.numero}`}>
                    <span className={proprio.icone} aria-hidden="true">
                      <Simbolo nome={n.icone} tamanho={1.15} />
                    </span>
                    <span className={styles.itemNome}>{n.rotulo}</span>
                    <span className={proprio.valor}>{n.valor}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Bloco>

          <Bloco id="estatisticas-equipe" icone="badge" titulo="Quem atende">
            <BarChart
              unidade="ativos"
              vazio="Ninguém atende ainda."
              dados={e.porProfissional.map((p) => ({ id: p.vinculoId, rotulo: p.nome, valor: p.ativos, detalhe: `${p.finalizados} finalizados` }))}
            />
          </Bloco>

          <Bloco id="estatisticas-meses" icone="trending_up" titulo="Inícios por mês">
            <BarChart
              unidade="inícios"
              dados={e.iniciadosPorMes.map((m) => ({ id: m.mes, rotulo: MES.format(new Date(`${m.mes}-15T12:00:00`)).replace('.', ''), valor: m.total }))}
            />
          </Bloco>
        </DuasColunas>
      )}
    </div>
  );
}

function numeros(e: EstatisticasDaClinica): Array<{ rotulo: string; valor: ReactNode; icone: NomeSimbolo }> {
  const a = e.acompanhamentos;
  return [
    { rotulo: 'Ativos', valor: a.ativos, icone: 'clinical_notes' },
    { rotulo: 'Começaram neste mês', valor: a.iniciadosNoMes, icone: 'event_available' },
    { rotulo: 'Falta marcar a consulta', valor: a.faltaMarcarConsulta, icone: 'event_busy' },
    { rotulo: 'Finalizados', valor: a.finalizados, icone: 'done_all' },
    { rotulo: 'Adesão média', valor: a.adesaoMedia === null ? 'Sem dado' : `${a.adesaoMedia.toLocaleString('pt-BR')}%`, icone: 'monitoring' },
    { rotulo: 'Em andamento', valor: <Valor valor={a.valorEmAndamento} />, icone: 'payments' },
  ];
}
