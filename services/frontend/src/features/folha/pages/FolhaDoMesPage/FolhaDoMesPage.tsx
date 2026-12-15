import { useState, type CSSProperties } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { abrirFolha, caminhoFolhas, fecharFolha } from '../../api';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { competenciaAtual, mudarCompetencia, nomeDaCompetencia } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Folha, FolhaResumo } from '../../types';
import form from '../../components/FormularioDeLancamento/FormularioDeLancamento.module.css';
import styles from '../folha.module.css';

/**
 * A folha do mês: um contracheque por pessoa, com o líquido à direita.
 *
 * A competência é escolhida por setas (o mês corrente primeiro). Mês sem folha mostra o
 * vazio com a única ação possível, "Abrir a folha", como tecla 3D: é a ação principal da
 * tela quando ela existe. Abrir de novo um mês já aberto inclui quem foi contratado depois
 * (o servidor completa): é a pílula "Incluir contratos novos" da barra.
 *
 * "Fechar o mês" (RF28) pede confirmação numa janela que diz o que trava e que não há
 * volta. A confirmação guarda o mês em que foi pedida: trocar de mês pelas setas a descarta.
 * Fechado, toda ação de escrita some e o PDF de cada contracheque passa a ser o comprovante.
 *
 * Os valores vêm prontos do servidor, os totais inclusive (`folha.totais`): a tela não
 * soma dinheiro.
 */
export function FolhaDoMesPage() {
  const { painel, clinicaId } = useClinicaAberta();
  /* O mês viaja na URL (`?mes=2026-09`): voltar do contracheque cai no mês de onde se
     saiu, e o link de um mês pode ser mandado a quem cuida da folha junto. */
  const [busca, setBusca] = useSearchParams();
  const doLink = busca.get('mes');
  const competencia = doLink && /^\d{4}-\d{2}$/.test(doLink) ? doLink : competenciaAtual();
  const setCompetencia = (c: string) => setBusca(c === competenciaAtual() ? {} : { mes: c }, { replace: true });
  const folhas = useConsulta<FolhaResumo[]>(painel?.folha ? caminhoFolhas(clinicaId) : null, mensagemDaFolha);
  const resumo = folhas.dados?.find((f) => f.competencia === competencia);
  const detalhe = useConsulta<Folha>(resumo ? `${caminhoFolhas(clinicaId)}/${resumo.id}` : null, mensagemDaFolha);
  const abertura = useAcao(mensagemDaFolha);
  const fechamento = useAcao(mensagemDaFolha);
  /* O mês da confirmação, e não um booleano: aberta num mês e trocada pelas setas, ela some. */
  const [fechando, setFechando] = useState<string | null>(null);
  /* Só as linhas que levam ao contracheque: o total não é clicável, e hover em quem
     não leva a lugar nenhum promete um clique que não existe. */
  const realce = useRealceDeslizante<HTMLUListElement>(`a.${secoes.registro}`);

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  async function abrir() {
    const r = await abertura.executar(() => abrirFolha(clinicaId, competencia), `Pagamentos de ${nomeDaCompetencia(competencia)} abertos.`);
    if (r.ok) {
      folhas.recarregar();
      detalhe.recarregar();
    }
  }

  async function fechar() {
    const r = await fechamento.executar(() => fecharFolha(clinicaId, resumo!.id), `${nomeDaCompetencia(competencia)} fechado.`);
    if (r.ok) {
      setFechando(null);
      folhas.recarregar();
      detalhe.recarregar();
    }
  }

  const folha = detalhe.dados;
  const pessoas = folha?.contracheques.length ?? 0;

  return (
    <div className={secoes.pagina}>
      {/* O painel de controle numa linha só, como o da Agenda: o nome com o mês ao lado e,
          à direita, a situação do mês, a ação de completar a folha e o botão que leva à
          página de Contratos. */}
      <BarraDaAba
        titulo="Financeiro"
        etiqueta={
          resumo && (
            <span className={styles.situacao} data-tom={resumo.fechada ? undefined : 'ok'}>
              {resumo.fechada ? 'Fechado' : 'Aberto'}
            </span>
          )
        }
        periodo={
          <SeletorDeMes
            ano={Number(competencia.slice(0, 4))}
            mes={Number(competencia.slice(5, 7)) - 1}
            aoMudar={(passo) => setCompetencia(mudarCompetencia(competencia, passo))}
            noLimite={competencia >= mudarCompetencia(competenciaAtual(), 1)}
            aoHoje={() => setCompetencia(competenciaAtual())}
          />
        }
      >
        {resumo && !resumo.fechada && (
          <Pilula icone="person_add" onClick={() => void abrir()} disabled={abertura.enviando}>
            {abertura.enviando ? 'Atualizando…' : 'Incluir contratos novos'}
          </Pilula>
        )}
        {resumo && !resumo.fechada && pessoas > 0 && (
          <Pilula icone="lock" aria-haspopup="dialog" onClick={() => { fechamento.limpar(); setFechando(competencia); }}>
            Fechar o mês
          </Pilula>
        )}
      </BarraDaAba>

      {folhas.erro && <Callout tom="erro">{folhas.erro}</Callout>}
      {abertura.erro && (
        <Callout tom="erro" role="alert">
          {abertura.erro}{' '}
          {abertura.erro.includes('contrato') && (
            <Link to={`/clinicas/${clinicaId}/contratos`} className={styles.linkNoAviso}>
              Ver contratos
            </Link>
          )}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {abertura.sucesso || fechamento.sucesso}
      </p>

      {folhas.dados && !resumo && (
        <div className={styles.vazio}>
          <p className={styles.vazioTexto}>Os pagamentos de {nomeDaCompetencia(competencia)} ainda não foram abertos.</p>
          <Button type="button" variant="primary" inline onClick={() => void abrir()} disabled={abertura.enviando}>
            {abertura.enviando ? 'Abrindo…' : 'Abrir o mês'}
          </Button>
        </div>
      )}

      {resumo?.fechada && (
        <Callout tom="info">Este mês foi fechado: os lançamentos travaram, e o PDF de cada contracheque é o comprovante do que foi pago.</Callout>
      )}

      {(folhas.carregando || (resumo && detalhe.carregando && !folha)) && (
        <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os pagamentos" />
      )}
      {detalhe.erro && <Callout tom="erro">{detalhe.erro}</Callout>}

      {folha && (
        <ul
          ref={realce.ref}
          className={`${secoes.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) repeat(3, minmax(9rem, 1fr))' } as CSSProperties}
        >
          <li className={secoes.cabecalho} aria-hidden="true">
            <span className={secoes.rotulo}>Pessoa</span>
            <span className={secoes.rotulo} data-direita>
              Proventos
            </span>
            <span className={secoes.rotulo} data-direita>
              Descontos
            </span>
            <span className={secoes.rotulo} data-direita>
              Líquido
            </span>
          </li>
          {folha.contracheques.map((c) => (
            <li key={c.id}>
              <Link to={`/clinicas/${clinicaId}/pagamentos/${folha.id}/contracheques/${c.id}`} className={secoes.registro}>
                <span className={secoes.avatar} aria-hidden="true">
                  <RetratoDoPaciente nome={c.funcionario.nome} avatar={c.funcionario.avatar} />
                </span>
                <span className={secoes.principal}>
                  {c.funcionario.nome}
                  <span className={secoes.secundario}>{c.cargo}</span>
                </span>
                <span className={`${secoes.coluna} ${styles.dinheiro}`}>
                  <span className="sr-only">Proventos</span>
                  <Valor valor={c.totalProventos} sinal="mais" />
                </span>
                <span className={`${secoes.coluna} ${styles.dinheiro}`}>
                  <span className="sr-only">Descontos</span>
                  <Valor valor={c.totalDescontos} sinal="menos" />
                </span>
                <span className={styles.liquido}>
                  <span className="sr-only">Líquido</span>
                  <Valor valor={c.valorLiquido} />
                </span>
              </Link>
            </li>
          ))}
          <li className={`${secoes.registro} ${styles.total}`}>
            <span className={styles.rotuloDoTotal}>
              Total do mês, {folha.contracheques.length} {folha.contracheques.length === 1 ? 'pessoa' : 'pessoas'}
            </span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>
              <Valor valor={folha.totais.proventos} sinal="mais" />
            </span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>
              <Valor valor={folha.totais.descontos} sinal="menos" />
            </span>
            <span className={styles.liquido}>
              <Valor valor={folha.totais.liquido} />
            </span>
          </li>
        </ul>
      )}

      {/* O FGTS não sai do líquido de ninguém: é o depósito da clínica, dito à parte e quieto. */}
      {folha && pessoas > 0 && (
        <p className={styles.fgts}>
          FGTS a depositar pela clínica <Valor valor={folha.totais.fgts} />
        </p>
      )}

      <Dialogo aberto={fechando === competencia} titulo={`Fechar ${nomeDaCompetencia(competencia)}`} aoFechar={() => setFechando(null)}>
        <div className={form.janela}>
          <p className={form.consequencia}>
            Os lançamentos {pessoas === 1 ? 'da pessoa' : `das ${pessoas} pessoas`} deste mês travam, e o salário e o cargo de cada uma ficam gravados como estão hoje: um reajuste depois não muda o que foi pago. Não há como reabrir.
          </p>
          {fechamento.erro && (
            <Callout tom="erro" role="alert">
              {fechamento.erro}
            </Callout>
          )}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setFechando(null)} disabled={fechamento.enviando}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" compact inline onClick={() => void fechar()} disabled={fechamento.enviando}>
              {fechamento.enviando ? 'Fechando…' : 'Fechar o mês'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>

      {folha && folha.contracheques.length === 0 && (
        <p className={secoes.vazio}>
          Ninguém neste mês. <ButtonLink to={`/clinicas/${clinicaId}/contratos`} variant="link" inline>Cadastre os contratos</ButtonLink> e inclua de novo.
        </p>
      )}
    </div>
  );
}
