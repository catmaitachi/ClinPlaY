import { useState, type CSSProperties } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { abrirFolha, caminhoFolhas } from '../../api';
import { Contratos } from '../../components/Contratos/Contratos';
import { SeletorDeCompetencia } from '../../components/SeletorDeCompetencia/SeletorDeCompetencia';
import { competenciaAtual, mudarCompetencia, nomeDaCompetencia } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Folha, FolhaResumo } from '../../types';
import styles from '../folha.module.css';

/**
 * A folha do mês: um contracheque por pessoa, com o líquido à direita.
 *
 * A competência é escolhida por setas (o mês corrente primeiro). Mês sem folha mostra o
 * vazio com a única ação possível, "Abrir a folha", como tecla 3D: é a ação principal da
 * tela quando ela existe. Abrir de novo um mês já aberto inclui quem foi contratado depois
 * (o servidor completa), e por isso a ação continua ao alcance, discreta, como `link`.
 *
 * Os contratos (e a rescisão de cada um) abrem em janela pela pílula "Contratos" da barra:
 * a Folha não tem submenu.
 *
 * Os valores vêm prontos do servidor: a tela não refaz conta nenhuma.
 */
export function FolhaDoMesPage() {
  const aberta = useClinicaAberta();
  const { painel, clinicaId } = aberta;
  const [contratosAbertos, setContratosAbertos] = useState(false);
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
  const realce = useRealceDeslizante<HTMLUListElement>(`.${secoes.registro}`);

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  async function abrir() {
    const r = await abertura.executar(() => abrirFolha(clinicaId, competencia), `Folha de ${nomeDaCompetencia(competencia)} aberta.`);
    if (r.ok) {
      folhas.recarregar();
      detalhe.recarregar();
    }
  }

  const folha = detalhe.dados;
  const total = (campo: 'totalProventos' | 'totalDescontos' | 'valorLiquido') =>
    folha?.contracheques.reduce((t, c) => t + c[campo], 0) ?? 0;

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Folha">
        <Contratos
          clinicaId={clinicaId}
          semContrato={painel.folha.pessoasSemContrato}
          aberto={contratosAbertos}
          setAberto={setContratosAbertos}
          aoMudar={() => {
            folhas.recarregar();
            detalhe.recarregar();
            aberta.recarregar();
          }}
        />
      </BarraDaAba>

      <div className={styles.faixa}>
        <SeletorDeCompetencia competencia={competencia} limite={mudarCompetencia(competenciaAtual(), 1)} aoMudar={setCompetencia} />
        {resumo && (
          <span className={styles.situacao} data-tom={resumo.fechada ? undefined : 'ok'}>
            {resumo.fechada ? 'Fechada' : 'Aberta'}
          </span>
        )}
        {resumo && !resumo.fechada && (
          <Button type="button" variant="link" inline onClick={() => void abrir()} disabled={abertura.enviando} className={styles.depois}>
            {abertura.enviando ? 'Atualizando…' : 'Incluir contratos novos'}
          </Button>
        )}
      </div>

      {folhas.erro && <Callout tom="erro">{folhas.erro}</Callout>}
      {abertura.erro && (
        <Callout tom="erro" role="alert">
          {abertura.erro}{' '}
          {abertura.erro.includes('contrato') && (
            <Button type="button" variant="link" inline onClick={() => setContratosAbertos(true)}>
              Ver contratos
            </Button>
          )}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {abertura.sucesso}
      </p>

      {folhas.dados && !resumo && (
        <div className={styles.vazio}>
          <p className={styles.vazioTexto}>A folha de {nomeDaCompetencia(competencia)} ainda não foi aberta.</p>
          <Button type="button" variant="primary" inline onClick={() => void abrir()} disabled={abertura.enviando}>
            {abertura.enviando ? 'Abrindo…' : 'Abrir a folha'}
          </Button>
        </div>
      )}

      {resumo?.fechada && <Callout tom="info">Esta folha foi fechada e não aceita mais alterações.</Callout>}

      {(folhas.carregando || (resumo && detalhe.carregando && !folha)) && (
        <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando a folha" />
      )}
      {detalhe.erro && <Callout tom="erro">{detalhe.erro}</Callout>}

      {folha && (
        <ul
          ref={realce.ref}
          className={`${secoes.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) repeat(2, minmax(max-content, 1fr)) minmax(max-content, 1fr)' } as CSSProperties}
        >
          <li className={styles.cabecalho} aria-hidden="true">
            <span />
            <span>Pessoa</span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>Benefícios</span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>Descontos</span>
            <span className={styles.liquido}>Líquido</span>
          </li>
          {folha.contracheques.map((c) => (
            <li key={c.id}>
              <Link to={`/clinicas/${clinicaId}/folha/${folha.id}/contracheques/${c.id}`} className={secoes.registro}>
                <span className={secoes.avatar} aria-hidden="true">
                  <RetratoDoPaciente nome={c.funcionario.nome} avatar={c.funcionario.avatar} />
                </span>
                <span className={secoes.principal}>
                  {c.funcionario.nome}
                  <span className={secoes.secundario}>{c.cargo}</span>
                </span>
                <span className={`${secoes.coluna} ${styles.dinheiro}`}>
                  <span className="sr-only">Benefícios</span>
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
              Total da folha, {folha.contracheques.length} {folha.contracheques.length === 1 ? 'pessoa' : 'pessoas'}
            </span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>
              <Valor valor={total('totalProventos')} sinal="mais" />
            </span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>
              <Valor valor={total('totalDescontos')} sinal="menos" />
            </span>
            <span className={styles.liquido}>
              <Valor valor={total('valorLiquido')} />
            </span>
          </li>
        </ul>
      )}

      {folha && folha.contracheques.length === 0 && (
        <p className={secoes.vazio}>
          Ninguém nesta folha.{' '}
          <Button type="button" variant="link" inline onClick={() => setContratosAbertos(true)}>
            Cadastre os contratos
          </Button>{' '}
          e inclua de novo.
        </p>
      )}
    </div>
  );
}
