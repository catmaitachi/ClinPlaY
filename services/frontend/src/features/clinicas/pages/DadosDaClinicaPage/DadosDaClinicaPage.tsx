import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoDasEstatisticas, editarClinica, mensagemDeErro } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import { Bento, CabecaDoDetalhe, Celula, Chip, Ficha, NumeroGrande, Numeros, Reserva, type Numero } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import type { EstatisticasDaClinica } from '../../types';
import styles from '../detalhe.module.css';
import proprio from './DadosDaClinicaPage.module.css';

/** O fuso como a pessoa o lê. A clínica nasce no horário de Brasília (CLI-Q1). */
const FUSOS: Record<string, string> = { 'America/Sao_Paulo': 'Horário de Brasília' };
const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const MES_E_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/**
 * A clínica (CLI-04, CLI-05, CLI-06) e as estatísticas dela (RF22) numa tela só,
 * em bento: a cabeça com o nome, a tag e a visibilidade na busca e, embaixo, as
 * células "Hoje" (o tamanho dela, cada número levando à aba dele), a adesão média
 * em destaque, os dados, o "Andamento" e os dois gráficos. "Hoje" e os dados vêm
 * do painel e aparecem na hora; o resto é contado pelo servidor a cada abertura e
 * chega depois, cada célula segurando o lugar do que vem.
 * Editar abre a janela que desce do topo.
 */
export function DadosDaClinicaPage() {
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [editando, setEditando] = useState(false);
  const consulta = useConsulta<EstatisticasDaClinica>(painel?.dados ? caminhoDasEstatisticas(clinicaId) : null, mensagemDeErro);
  if (!painel) return null;
  if (!painel.dados) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const { clinica, dados } = painel;
  const e = consulta.dados;

  const hoje: Numero[] = [
    {
      rotulo: 'Profissionais',
      valor: dados.contagens.profissionais,
      icone: 'badge',
      para: painel.equipe ? `/clinicas/${clinicaId}/profissionais` : undefined,
      detalhe: e && juntar(`${e.equipe.atendendo} atendendo`, pedidos(e.equipe.pedidosPendentes)),
    },
    {
      rotulo: 'Pacientes',
      valor: dados.contagens.pacientes,
      icone: 'groups',
      para: painel.pacientes ? `/clinicas/${clinicaId}/pacientes` : undefined,
      detalhe: e && juntar(`${e.pacientes.emAcompanhamento} em acompanhamento`, pedidos(e.pacientes.pedidosPendentes)),
    },
    { rotulo: 'Acompanhamentos', valor: dados.contagens.tratamentosAtivos, icone: 'clinical_notes', para: `/clinicas/${clinicaId}/tratamentos`, detalhe: e && 'ativos' },
    { rotulo: 'Exercícios', valor: dados.contagens.exercicios, icone: 'physical_therapy', para: painel.exercicios ? `/clinicas/${clinicaId}/exercicios` : undefined, detalhe: e && 'publicados' },
  ];

  return (
    <div className={styles.pagina}>
      <CabecaDoDetalhe
        retrato={<Simbolo nome="domain" tamanho={1.5} />}
        titulo={clinica.nome}
        chips={
          <>
            <Chip>@{dados.tag}</Chip>
            <Chip tom={dados.publica ? 'ok' : undefined}>{dados.publica ? 'Aparece na busca' : 'Fora da busca'}</Chip>
          </>
        }
        acoes={
          <Pilula icone="edit" onClick={() => setEditando(true)} aria-haspopup="dialog">
            Editar
          </Pilula>
        }
      />

      <Dialogo aberto={editando} titulo="Editar a clínica" largura="largo" aoFechar={() => setEditando(false)}>
        <FormularioDaClinica
          inicial={{
            nome: clinica.nome,
            cnpj: dados.cnpj ?? '',
            tag: dados.tag,
            uf: clinica.uf,
            cidade: clinica.cidade,
            especialidade: clinica.especialidade,
            publica: dados.publica,
          }}
          comVisibilidade
          tagSegueONome={false}
          naJanela
          rotuloEnviar="Salvar dados"
          enviar={(edicao) => editarClinica(clinicaId, edicao)}
          aoConcluir={() => {
            setEditando(false);
            recarregar();
          }}
          cancelar={
            <Button type="button" variant="link" inline onClick={() => setEditando(false)}>
              Cancelar
            </Button>
          }
        />
      </Dialogo>

      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      <Bento className={proprio.areas}>
        <Celula area="hoje" id="clinica-hoje" icone="today" titulo="Hoje">
          <Numeros itens={hoje} />
        </Celula>

        <Celula area="adesao" destaque>
          {e ? (
            <NumeroGrande
              icone="monitoring"
              rotulo="Adesão média"
              valor={e.acompanhamentos.adesaoMedia === null ? 'Sem dado' : `${e.acompanhamentos.adesaoMedia.toLocaleString('pt-BR')}%`}
              detalhe="dos acompanhamentos ativos"
            />
          ) : (
            <Reserva altura="6rem" rotulo="Carregando a adesão" />
          )}
        </Celula>

        <Celula area="dados">
          <Ficha
            titulo="Dados"
            icone="domain"
            itens={[
              { rotulo: 'Especialidade', valor: clinica.especialidade },
              { rotulo: 'Cidade', valor: `${clinica.cidade}, ${clinica.uf}` },
              { rotulo: 'CNPJ', valor: dados.cnpj ?? 'Sem CNPJ' },
              { rotulo: 'Fuso', valor: FUSOS[dados.fuso] ?? dados.fuso },
              { rotulo: 'Responsável', valor: dados.responsavel },
            ]}
          />
        </Celula>

        <Celula area="andamento" id="clinica-andamento" icone="clinical_notes" titulo="Andamento">
          {e ? <Numeros itens={andamento(e)} /> : <Reserva rotulo="Carregando o andamento" />}
        </Celula>

        <Celula area="inicios" id="clinica-inicios" icone="trending_up" titulo="Inícios por mês">
          {e ? (
            <LineChart
              preencher
              rotulo="Acompanhamentos iniciados por mês, nos últimos doze meses"
              pontos={inicios(e)}
              maximo={Math.max(1, ...e.iniciadosPorMes.map((m) => m.total))}
              marcas={[0, Math.max(1, ...e.iniciadosPorMes.map((m) => m.total))]}
              vazio="Nenhum acompanhamento começou ainda."
            />
          ) : (
            <Reserva altura="12rem" rotulo="Carregando os inícios" />
          )}
        </Celula>

        <Celula area="quem" id="clinica-quem-atende" icone="badge" titulo="Quem atende">
          {e ? (
            <BarChart
              unidade="ativos"
              vazio="Ninguém atende ainda."
              dados={e.porProfissional.map((p) => ({ id: p.vinculoId, rotulo: p.nome, valor: p.ativos, detalhe: `${p.finalizados} finalizados` }))}
            />
          ) : (
            <Reserva altura="12rem" rotulo="Carregando quem atende" />
          )}
        </Celula>
      </Bento>
    </div>
  );
}

function pedidos(n: number | null): string | null {
  if (!n) return null;
  return n === 1 ? '1 pedido' : `${n} pedidos`;
}

function juntar(...partes: Array<string | null>): string {
  return partes.filter(Boolean).join(', ');
}

/** Os números do andamento. "Ativos" está em "Hoje" e a adesão tem a célula dela. */
function andamento(e: EstatisticasDaClinica): Numero[] {
  const a = e.acompanhamentos;
  return [
    { rotulo: 'Começaram neste mês', valor: a.iniciadosNoMes, icone: 'event_available' },
    { rotulo: 'Falta marcar a consulta', valor: a.faltaMarcarConsulta, icone: 'event_busy' },
    { rotulo: 'Finalizados', valor: a.finalizados, icone: 'done_all' },
    { rotulo: 'Em andamento', valor: <Valor valor={a.valorEmAndamento} />, icone: 'payments' },
  ];
}

/** Os doze meses na linha: o mês curto embaixo do ponto, o mês e o ano por extenso para o leitor de tela. */
function inicios(e: EstatisticasDaClinica): PontoDaLinha[] {
  return e.iniciadosPorMes.map((m) => {
    const data = new Date(`${m.mes}-15T12:00:00`);
    return { id: m.mes, rotulo: MES.format(data).replace('.', ''), valor: m.total, descricao: `${MES_E_ANO.format(data)}: ${m.total === 1 ? '1 início' : `${m.total} inícios`}` };
  });
}
