import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { LineChart } from '../../../../components/ui/LineChart/LineChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula, PilulaLink } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoDasEstatisticas, editarClinica, mensagemDeErro } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import { RankingDePacientes } from '../../components/RankingDePacientes/RankingDePacientes';
import { Bento, CabecaDoDetalhe, Celula, Chip, Ficha, NumeroGrande, Numeros, Reserva, type Numero } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import { adesao, andamento, inicios, juntar, pedidos, tetoDosInicios } from '../../numerosDaClinica';
import type { EstatisticasDaClinica } from '../../types';
import styles from '../detalhe.module.css';
import proprio from './DadosDaClinicaPage.module.css';

/** O fuso como a pessoa o lê. A clínica nasce no horário de Brasília (CLI-Q1). */
const FUSOS: Record<string, string> = { 'America/Sao_Paulo': 'Horário de Brasília' };

/**
 * A clínica (CLI-04, CLI-05, CLI-06) e as estatísticas dela (RF22) numa tela só,
 * em bento: a cabeça com o nome, a tag e a visibilidade na busca e, embaixo, as
 * células "Hoje" (o tamanho dela, cada número levando à aba dele), a adesão média
 * em destaque, os dados, o "Andamento" e os dois gráficos. "Hoje" e os dados vêm
 * do painel e aparecem na hora; o resto é contado pelo servidor a cada abertura e
 * chega depois, cada célula segurando o lugar do que vem.
 * Editar abre a janela que desce do topo. Quem é responsável por duas ou mais clínicas num
 * plano com a marca ganha a pílula da visão delas juntas (RF22).
 */
export function DadosDaClinicaPage() {
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [editando, setEditando] = useState(false);
  const consulta = useConsulta<EstatisticasDaClinica>(painel?.dados ? caminhoDasEstatisticas(clinicaId) : null, mensagemDeErro);
  if (!painel) return null;
  if (!painel.dados) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const { clinica, dados } = painel;
  // O ranking dos pacientes (RF36) é só do responsável: o servidor recusa os outros.
  const responsavel = Boolean(painel.clinica?.cargo.responsavel);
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
          <>
            {clinica.naVisaoConsolidada && (
              <PilulaLink icone="monitoring" to={`/clinicas/${clinicaId}/clinica/todas`}>
                Todas as suas clínicas
              </PilulaLink>
            )}
            <Pilula icone="edit" onClick={() => setEditando(true)} aria-haspopup="dialog">
              Editar
            </Pilula>
          </>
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

      <Bento className={responsavel ? `${proprio.areas} ${proprio.comRanking}` : proprio.areas}>
        <Celula area="hoje" id="clinica-hoje" icone="today" titulo="Hoje">
          <Numeros itens={hoje} />
        </Celula>

        <Celula area="adesao" destaque>
          {e ? (
            <NumeroGrande
              icone="monitoring"
              rotulo="Adesão média"
              valor={adesao(e)}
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
              maximo={tetoDosInicios(e)}
              marcas={[0, tetoDosInicios(e)]}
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

        {responsavel && (
          <Celula area="ranking" id="clinica-ranking" icone="leaderboard" titulo="Pacientes mais ativos" nota="pelas vezes que fizeram os exercícios">
            <RankingDePacientes clinicaId={clinicaId} />
          </Celula>
        )}
      </Bento>
    </div>
  );
}
