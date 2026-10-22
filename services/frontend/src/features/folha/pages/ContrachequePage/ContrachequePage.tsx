import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { salvarArquivo } from '../../../../lib/arquivo';
import { Bento, CabecaDoDetalhe, Celula, Chip, Ficha, NumeroGrande, Voltar } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import detalhe from '../../../clinicas/pages/detalhe.module.css';
import { atualizarLancamento, baixarContracheque, caminhoFolhas, criarLancamento, excluirLancamento } from '../../api';
import { BlocoDeLancamentos, DescontosLegais, type Edicao } from '../../components/BlocoDeLancamentos/BlocoDeLancamentos';
import { MemoriaDaConta } from '../../components/MemoriaDaConta/MemoriaDaConta';
import { nomeDaCompetencia, nomeDoContracheque } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Contracheque, Folha, NaturezaLancamento } from '../../types';
import local from './ContrachequePage.module.css';

/**
 * O contracheque de uma pessoa num mês, em bento: o líquido em destaque, o resumo (salário,
 * proventos, descontos e o FGTS), os lançamentos e os descontos legais (RF26).
 *
 * Os legais só se leem: são conta do servidor, e mudar o resultado é mudar o contrato ou os
 * lançamentos. "Ver a conta" abre a memória inteira numa janela, em vez de esticar a página
 * com a conta de cada imposto. O PDF (RF29) fica na cabeça, com a ação que ele é dita antes
 * do clique: prévia com o mês aberto, comprovante com ele fechado.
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
  const [vendoConta, setVendoConta] = useState(false);
  const pdf = useAcao(mensagemDaFolha);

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

  /* O download leva o token, e por isso não é um link: o arquivo vem como Blob e sai por um
     link temporário (`salvarArquivo`), com o mesmo nome que o servidor daria. */
  async function baixarPdf(contracheque: Contracheque, competencia: string, fechada: boolean) {
    const r = await pdf.executar(() => baixarContracheque(clinicaId, contracheque.id), fechada ? 'Contracheque baixado.' : 'Prévia baixada.');
    if (r.ok) salvarArquivo(r.valor, nomeDoContracheque(competencia, contracheque.funcionario.nome));
  }

  return (
    <div className={detalhe.pagina}>
      <Voltar para={voltar}>{folha ? `Financeiro de ${nomeDaCompetencia(folha.competencia)}` : 'Financeiro'}</Voltar>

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
            acoes={
              <Pilula icone="picture_as_pdf" onClick={() => void baixarPdf(c, folha.competencia, folha.fechada)} disabled={pdf.enviando} aria-busy={pdf.enviando || undefined}>
                {pdf.enviando ? 'Gerando o PDF…' : folha.fechada ? 'Baixar PDF' : 'Prévia em PDF'}
              </Pilula>
            }
          />
          {pdf.erro && (
            <Callout tom="erro" role="alert">
              {pdf.erro}
            </Callout>
          )}

          {folha.fechada && <Callout tom="info">Este mês foi fechado e não aceita mais alterações.</Callout>}
          <p className="sr-only" role="status" aria-live="polite">
            {aviso || pdf.sucesso}
          </p>

          <Bento className={local.areas}>
            <Celula area="liquido" destaque>
              <NumeroGrande icone="payments" rotulo="Líquido" valor={<Valor valor={c.valorLiquido} />} detalhe={`em ${nomeDaCompetencia(folha.competencia)}`} />
            </Celula>
            <Celula area="resumo">
              <Ficha
                titulo="Resumo"
                icone="receipt_long"
                itens={[
                  { rotulo: 'Salário base', valor: <Valor valor={c.salarioBase} /> },
                  { rotulo: 'Proventos, com o salário', valor: <Valor valor={c.totalProventos} sinal="mais" /> },
                  { rotulo: 'Descontos', valor: <Valor valor={c.totalDescontos} sinal="menos" /> },
                  { rotulo: 'FGTS do mês, pela clínica', valor: <Valor valor={c.calculo.fgts.valor} /> },
                ]}
              />
            </Celula>
            <Celula area="proventos" id="proventos" icone="redeem" titulo="Benefícios e adicionais">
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
            </Celula>
            <Celula area="descontos" id="descontos" icone="money_off" titulo="Descontos">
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
            </Celula>
            <Celula area="legais" id="legais" icone="calculate" titulo="Descontos legais">
              <DescontosLegais calculo={c.calculo} aoVerConta={() => setVendoConta(true)} />
            </Celula>
          </Bento>

          <Dialogo aberto={vendoConta} titulo={`A conta de ${nomeDaCompetencia(folha.competencia)}`} aoFechar={() => setVendoConta(false)}>
            <MemoriaDaConta contracheque={c} />
          </Dialogo>
        </>
      )}
    </div>
  );
}
