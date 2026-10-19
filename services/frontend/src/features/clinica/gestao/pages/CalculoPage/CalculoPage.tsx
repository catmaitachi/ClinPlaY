import { Fragment, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../../components/ui/icons';
import { SelectField } from '../../../../../components/ui/SelectField/SelectField';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { Pessoa } from '../../../components/Pessoa/Pessoa';
import { useClinicaAtual } from '../../../hooks/useClinica';
import { MemoriaDeCalculo } from '../../components/MemoriaDeCalculo/MemoriaDeCalculo';
import { nomeDaCompetencia, reais } from '../../formato';
import { useFolha } from '../../hooks/useGestao';
import styles from '../../gestao.module.css';

/**
 * O cálculo do salário de cada profissional (RF26): proventos, descontos legais e líquido
 * final, com a memória de cálculo de cada um.
 *
 * É uma LEITURA da folha, e não uma segunda folha: os números são os mesmos que a folha de
 * pagamento mostra, saídos do mesmo cálculo no servidor. Mudar o resultado é mudar o contrato
 * (o salário) ou os lançamentos (os eventos do mês), e a página leva até lá em vez de abrir
 * uma segunda porta para a mesma coisa.
 *
 * A guarda de permissão é de tela, como a da folha: quem protege os dados é o servidor.
 */
export function CalculoPage() {
  const { minha, pode } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;

  if (!pode('adminFolha')) {
    return <div className={styles.pilha}>
      <Callout tom="aviso" role="alert">O cálculo do salário é de quem tem a permissão de folha nesta clínica.</Callout>
      <ButtonLink inline variant="secondary" to={`${base}/gestao`}>Voltar à gestão</ButtonLink>
    </div>;
  }
  return <ConteudoCalculo clinicaId={minha.clinica.id} base={base} />;
}

/**
 * `?folha=` e `?pessoa=` vêm do "Ver o cálculo" de um contracheque, e só decidem o primeiro
 * quadro: a folha que abre e a memória que já vem aberta. Depois, quem escolhe é a pessoa.
 */
function ConteudoCalculo({ clinicaId, base }: { clinicaId: string; base: string }) {
  const [parametros] = useSearchParams();
  const folha = useFolha(clinicaId, parametros.get('folha'));
  const [aberto, setAberto] = useState<string | null>(() => parametros.get('pessoa'));
  const lista = folha.folhas.dados;
  const detalhe = folha.detalhe.dados;
  const competencia = detalhe ? nomeDaCompetencia(detalhe.competencia) : '';
  /* Volta para a MESMA competência: quem veio do "Ver o cálculo" de outubro volta a outubro. */
  const folhaDePagamento = `${base}/gestao/folha${folha.folhaId ? `?folha=${folha.folhaId}` : ''}`;

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Cálculo do salário</h2>
          <p className={styles.trilha}><Link to={`${base}/gestao`}>Gestão</Link></p>
        </div>
        <ButtonLink inline size="sm" variant="secondary" to={folhaDePagamento}>
          <ArrowLeftIcon size={18} strokeWidth={2.2} /> Voltar à folha de pagamento
        </ButtonLink>
      </header>
      <p className={styles.nota}>
        O sistema calcula o INSS, o imposto de renda e o desconto do vale-transporte a partir do salário do contrato e
        dos lançamentos do mês. Para mudar o resultado, mude o contrato ou os lançamentos
        na <Link to={`${base}/gestao/folha`}>folha de pagamento</Link>.
      </p>

      {folha.folhas.erro && <Callout tom="erro" role="alert">{folha.folhas.erro} <Button inline variant="ghost" onClick={folha.folhas.recarregar}>Tentar novamente</Button></Callout>}
      {folha.folhas.carregando && <p role="status">Carregando folhas…</p>}
      {lista && lista.length === 0 && (
        <p className={styles.vazio}>Nenhuma folha ainda. <Link to={`${base}/gestao/folha`}>Abra a folha do mês</Link> para ver o cálculo.</p>
      )}
      {!!lista?.length && (
        <div className={styles.competencia}>
          <SelectField label="Competência" value={folha.folhaId ?? ''} onChange={(e) => folha.escolher(e.target.value)}
            options={lista.map((f) => ({ value: f.id, label: `${nomeDaCompetencia(f.competencia)}${f.fechada ? ' (fechada)' : ''}` }))} />
        </div>
      )}

      {folha.detalhe.erro && <Callout tom="erro" role="alert">{folha.detalhe.erro} <Button inline variant="ghost" onClick={folha.detalhe.recarregar}>Tentar novamente</Button></Callout>}
      {folha.detalhe.carregando && <p role="status">Carregando o cálculo…</p>}

      {detalhe && (
        <section className={styles.secao} aria-labelledby="titulo-totais">
          <h3 className={styles.tituloComIcone} id="titulo-totais"><Simbolo nome="payments" /> Folha de {competencia}</h3>
          <dl className={styles.totais}>
            <div><dt>Proventos</dt><dd>{reais(detalhe.totais.proventos)}</dd></div>
            <div><dt>Descontos</dt><dd>{reais(detalhe.totais.descontos)}</dd></div>
            <div className={styles.liquido}><dt>Líquido a pagar</dt><dd>{reais(detalhe.totais.liquido)}</dd></div>
            <div><dt>FGTS a depositar</dt><dd>{reais(detalhe.totais.fgts)}</dd></div>
          </dl>
        </section>
      )}

      {detalhe && (
        <section className={styles.secao} aria-labelledby="titulo-salarios">
          <h3 className={styles.tituloComIcone} id="titulo-salarios"><Simbolo nome="calculate" /> Salário de cada profissional</h3>
          {folha.contracheques.length === 0 ? (
            <p className={styles.vazio}>Ninguém nesta folha.</p>
          ) : (
            <div className={styles.rolagem}><table className={styles.tabela}>
              <caption className="sr-only">Salário de cada profissional em {competencia}</caption>
              <thead><tr>
                <th scope="col">Profissional</th>
                <th scope="col" className={`${styles.colunaExtra} ${styles.dinheiro}`}>Proventos</th>
                <th scope="col" className={`${styles.colunaExtra} ${styles.dinheiro}`}>Descontos legais</th>
                <th scope="col" className={`${styles.colunaExtra} ${styles.dinheiro}`}>Outros descontos</th>
                <th scope="col" className={`${styles.colunaExtra} ${styles.dinheiro}`}>Líquido</th>
                <th scope="col">Cálculo</th>
              </tr></thead>
              <tbody>{folha.contracheques.map((c) => {
                const vinculo = c.funcionario.vinculoId;
                const expandido = aberto === vinculo;
                return <Fragment key={c.id}>
                  <tr>
                    <td><Pessoa nome={c.funcionario.nome} detalhe={c.cargo} avatar={c.funcionario.avatar} />
                      <span className={styles.mobileResumo}>Líquido {reais(c.valorLiquido)} · legais {reais(c.calculo.descontosLegais)}</span></td>
                    <td className={`${styles.colunaExtra} ${styles.dinheiro}`}>{reais(c.totalProventos)}</td>
                    <td className={`${styles.colunaExtra} ${styles.dinheiro}`}>{reais(c.calculo.descontosLegais)}</td>
                    <td className={`${styles.colunaExtra} ${styles.dinheiro}`}>{reais(c.calculo.descontosLancados)}</td>
                    <td className={`${styles.colunaExtra} ${styles.dinheiro}`}><strong>{reais(c.valorLiquido)}</strong></td>
                    <td><Button inline size="sm" variant="secondary" aria-expanded={expandido}
                      aria-controls={expandido ? `calculo-${vinculo}` : undefined}
                      aria-label={`${expandido ? 'Fechar' : 'Ver'} o cálculo de ${c.funcionario.nome}`}
                      onClick={() => setAberto(expandido ? null : vinculo)}>{expandido ? 'Fechar' : 'Ver cálculo'}</Button></td>
                  </tr>
                  {expandido && <tr><td colSpan={6} id={`calculo-${vinculo}`}>
                    <MemoriaDeCalculo contracheque={c} />
                  </td></tr>}
                </Fragment>;
              })}</tbody>
            </table></div>
          )}
        </section>
      )}
    </div>
  );
}
