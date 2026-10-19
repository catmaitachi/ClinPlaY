import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { ChevronDownIcon } from '../../../../../components/ui/icons';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { salvarArquivo } from '../../../../../lib/arquivo';
import { Pessoa } from '../../../components/Pessoa/Pessoa';
import { baixarContracheque } from '../../api';
import { linhasLegais } from '../../calculo';
import { nomeDoContracheque, reais } from '../../formato';
import { useGestaoAcao } from '../../hooks/useGestao';
import type { Contracheque } from '../../types';
import { ListaLancamentos } from '../ListaLancamentos/ListaLancamentos';
import styles from '../../gestao.module.css';

type CartaoContrachequeProps = {
  clinicaId: string;
  contracheque: Contracheque;
  fechada: boolean;
  /** `2026-10`: só dá nome ao PDF. */
  competencia: string;
  aoAtualizar: (contracheque: Contracheque) => void;
  /** A memória de cálculo desta pessoa nesta competência (RF26). */
  hrefCalculo: string;
};

/**
 * O contracheque de uma pessoa: quem é, os quatro números e os lançamentos, na ordem do
 * holerite: primeiro o que entra (benefícios e adicionais, RF24), depois o que sai
 * (descontos, RF25) e, por fim, os descontos legais que o sistema calcula (RF26).
 *
 * Os totais vêm do servidor a cada escrita (a lista devolve o contracheque somado), então
 * o líquido na tela é sempre o que o servidor calculou, nunca uma conta feita aqui. Os
 * descontos legais aparecem aqui, sem botão nenhum, porque estão dentro do total de
 * descontos: sem eles, as linhas embaixo não fechariam com o número em cima. A conta de cada
 * um fica na página do cálculo, a um clique.
 *
 * O PDF (RF29) fica no cabeçalho do cartão, ao lado de quem é: é o documento DESTA pessoa.
 * Com a folha aberta ele é uma prévia, e o rótulo diz isso antes do clique.
 *
 * O cartão nasce FECHADO: quem e os quatro números, que é o que se confere numa folha de
 * várias pessoas. Os lançamentos abrem num botão. Eles ficam montados com `hidden`, e não
 * saem da árvore, para fechar o cartão não apagar um lançamento que alguém digitava.
 */
export function CartaoContracheque({
  clinicaId, contracheque, fechada, competencia, aoAtualizar, hrefCalculo,
}: CartaoContrachequeProps) {
  const c = contracheque;
  const idLegais = `legais-${c.id}`;
  const idDetalhes = `detalhes-${c.id}`;
  const [aberto, setAberto] = useState(false);
  const pdf = useGestaoAcao();
  const rotuloPdf = fechada ? 'Baixar PDF' : 'Prévia em PDF';
  const rotuloAlternar = aberto ? 'Ocultar benefícios e descontos' : 'Ver benefícios e descontos';

  async function baixar() {
    const resultado = await pdf.executar(() => baixarContracheque(clinicaId, c.id),
      `Contracheque de ${c.funcionario.nome} baixado.`);
    if (resultado.ok) salvarArquivo(resultado.valor, nomeDoContracheque(competencia, c.funcionario.nome));
  }

  return (
    <li className={styles.contracheque} aria-label={`Contracheque de ${c.funcionario.nome}`}>
      <div className={styles.secaoCabecalho}>
        <Pessoa nome={c.funcionario.nome} detalhe={c.cargo} avatar={c.funcionario.avatar} />
        <Button inline size="sm" variant="secondary" disabled={pdf.enviando} onClick={() => void baixar()}
          aria-label={`${rotuloPdf} do contracheque de ${c.funcionario.nome}`}>
          <Simbolo nome="picture_as_pdf" /> {pdf.enviando ? 'Gerando…' : rotuloPdf}
        </Button>
      </div>
      {pdf.erro && <Callout tom="erro" role="alert">{pdf.erro}</Callout>}
      <p className="sr-only" role="status">{pdf.sucesso}</p>
      <dl className={styles.totais}>
        <div><dt>Salário base</dt><dd>{reais(c.salarioBase)}</dd></div>
        <div><dt>Proventos</dt><dd>{reais(c.totalProventos)}</dd></div>
        <div><dt>Descontos</dt><dd>{reais(c.totalDescontos)}</dd></div>
        <div className={styles.liquido}><dt>Líquido</dt><dd>{reais(c.valorLiquido)}</dd></div>
      </dl>
      <Button inline size="sm" variant="ghost" className={styles.alternar} aria-expanded={aberto} aria-controls={idDetalhes}
        aria-label={`${rotuloAlternar} de ${c.funcionario.nome}`} onClick={() => setAberto(!aberto)}>
        <ChevronDownIcon size={18} strokeWidth={2.2} /> {rotuloAlternar}
      </Button>
      <div className={styles.detalhes} id={idDetalhes} hidden={!aberto}>
        <ListaLancamentos clinicaId={clinicaId} contracheque={c} natureza="PROVENTO" titulo="Benefícios e adicionais"
          icone="redeem" rotuloNovo="Lançar benefício" vazio="Nenhum benefício ou adicional neste mês." fechada={fechada}
          aoAtualizar={aoAtualizar} />
        <ListaLancamentos clinicaId={clinicaId} contracheque={c} natureza="DESCONTO" titulo="Descontos" icone="money_off"
          rotuloNovo="Lançar desconto" vazio="Nenhum desconto neste mês." fechada={fechada} aoAtualizar={aoAtualizar} />
        <DescontosLegais contracheque={c} idTitulo={idLegais} hrefCalculo={hrefCalculo} />
      </div>
    </li>
  );
}

type DescontosLegaisProps = { contracheque: Contracheque; idTitulo: string; hrefCalculo: string };

/** INSS, IRRF e a parte do vale (RF26): sem botão, porque o sistema calcula. */
function DescontosLegais({ contracheque: c, idTitulo, hrefCalculo }: DescontosLegaisProps) {
  return (
    <section className={styles.grupo} aria-labelledby={idTitulo}>
      <div className={styles.secaoCabecalho}>
        <h3 className={styles.subtitulo} id={idTitulo}><Simbolo nome="calculate" /> Descontos legais</h3>
        <Link to={hrefCalculo} aria-label={`Ver o cálculo do salário de ${c.funcionario.nome}`}>Ver o cálculo</Link>
      </div>
      <ul className={styles.lancamentos}>
        {linhasLegais(c.calculo).map((l) => (
          <li key={l.chave} className={styles.lancamento}>
            <span className={styles.lancamentoTexto}>
              <strong>{l.rotulo}</strong>
              <span className={styles.calculo}>{l.resumo}</span>
            </span>
            <span className={styles.total}>{reais(l.valor)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
