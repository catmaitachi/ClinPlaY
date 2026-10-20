import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha, Voltar } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import detalhe from '../../../clinicas/pages/detalhe.module.css';
import { atualizarLancamento, caminhoFolhas, criarLancamento, excluirLancamento } from '../../api';
import { BlocoDeLancamentos, type Edicao } from '../../components/BlocoDeLancamentos/BlocoDeLancamentos';
import { nomeDaCompetencia } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Contracheque, Folha, NaturezaLancamento } from '../../types';

/**
 * O contracheque de uma pessoa num mês: o resumo ao lado (salário, benefícios, descontos e
 * o líquido em destaque) e, no corpo, os dois blocos de lançamentos.
 *
 * Toda escrita devolve o contracheque inteiro já somado, e é ele que passa a valer na
 * tela: reler a folha inteira a cada lançamento piscaria o resumo à toa.
 */
export function ContrachequePage() {
  const { folhaId = '', contrachequeId = '' } = useParams();
  const { painel, clinicaId } = useClinicaAberta();
  const consulta = useConsulta<Folha>(painel?.folha ? `${caminhoFolhas(clinicaId)}/${folhaId}` : null, mensagemDaFolha);
  const [atualizado, setAtualizado] = useState<Contracheque | null>(null);
  const [edicao, setEdicao] = useState<Edicao>(null);
  const [aviso, setAviso] = useState('');

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  const folha = consulta.dados;
  const lido = folha?.contracheques.find((c) => c.id === contrachequeId);
  const c = atualizado?.id === contrachequeId ? atualizado : lido;
  const voltar = folha ? `/clinicas/${clinicaId}/pagamentos?mes=${folha.competencia}` : `/clinicas/${clinicaId}/pagamentos`;

  const aoConcluir = (novo: Contracheque, mensagem: string) => {
    setAtualizado(novo);
    setAviso(mensagem);
  };
  const doTipo = (n: NaturezaLancamento) => c?.lancamentos.filter((l) => l.natureza === n) ?? [];

  return (
    <div className={detalhe.pagina}>
      <Voltar para={voltar}>{folha ? `Pagamentos de ${nomeDaCompetencia(folha.competencia)}` : 'Pagamentos'}</Voltar>

      {consulta.carregando && <div className={detalhe.esqueleto} aria-busy="true" aria-label="Carregando o contracheque" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
      {folha && !c && <Callout tom="erro">Este contracheque não está mais nesta folha.</Callout>}

      {folha && c && (
        <>
          <CabecaDoDetalhe
            retrato={<RetratoDoPaciente nome={c.funcionario.nome} avatar={c.funcionario.avatar} />}
            titulo={c.funcionario.nome}
            chips={
              <>
                <Chip>{c.cargo}</Chip>
                <Chip tom={folha.fechada ? undefined : 'ok'}>
                  {nomeDaCompetencia(folha.competencia)}
                  {folha.fechada ? ', fechada' : ''}
                </Chip>
              </>
            }
          />

          {folha.fechada && <Callout tom="info">Este mês foi fechado e não aceita mais alterações.</Callout>}
          <p className="sr-only" role="status" aria-live="polite">
            {aviso}
          </p>

          <DuasColunas
            lado={
              <Ficha
                titulo="Resumo"
                icone="receipt_long"
                itens={[
                  { rotulo: 'Salário base', valor: <Valor valor={c.salarioBase} /> },
                  { rotulo: 'Benefícios e adicionais', valor: <Valor valor={c.totalProventos} sinal="mais" /> },
                  { rotulo: 'Descontos', valor: <Valor valor={c.totalDescontos} sinal="menos" /> },
                  { rotulo: 'Líquido', valor: <Valor valor={c.valorLiquido} destaque /> },
                ]}
              />
            }
          >
            <Bloco id="proventos" icone="redeem" titulo="Benefícios e adicionais">
              <BlocoDeLancamentos
                natureza="PROVENTO"
                lancamentos={doTipo('PROVENTO')}
                fechada={folha.fechada}
                edicao={edicao}
                editar={setEdicao}
                criar={(dados) => criarLancamento(clinicaId, c.id, 'PROVENTO', dados)}
                atualizar={(id, dados) => atualizarLancamento(clinicaId, c.id, 'PROVENTO', id, dados)}
                excluir={(id) => excluirLancamento(clinicaId, c.id, 'PROVENTO', id)}
                aoConcluir={aoConcluir}
              />
            </Bloco>
            <Bloco id="descontos" icone="money_off" titulo="Descontos">
              <BlocoDeLancamentos
                natureza="DESCONTO"
                lancamentos={doTipo('DESCONTO')}
                fechada={folha.fechada}
                edicao={edicao}
                editar={setEdicao}
                criar={(dados) => criarLancamento(clinicaId, c.id, 'DESCONTO', dados)}
                atualizar={(id, dados) => atualizarLancamento(clinicaId, c.id, 'DESCONTO', id, dados)}
                excluir={(id) => excluirLancamento(clinicaId, c.id, 'DESCONTO', id)}
                aoConcluir={aoConcluir}
              />
            </Bloco>
          </DuasColunas>
        </>
      )}
    </div>
  );
}
