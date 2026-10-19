import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { descreverTabelas, efeitoNaBase, linhasLegais } from '../../calculo';
import { CATEGORIAS } from '../../constants';
import { descreverCalculo, numero, reais } from '../../formato';
import type { Contracheque, Lancamento } from '../../types';
import styles from '../../gestao.module.css';

type LinhaProps = { rotulo: string; detalhes: readonly (string | null)[]; valor: number };

/** Uma linha do extrato: o que é e de onde veio à esquerda, o valor à direita. */
function Linha({ rotulo, detalhes, valor }: LinhaProps) {
  return (
    <li className={styles.lancamento}>
      <span className={styles.lancamentoTexto}>
        <strong>{rotulo}</strong>
        {detalhes.filter(Boolean).map((d) => <span key={d} className={styles.calculo}>{d}</span>)}
      </span>
      <span className={styles.total}>{reais(valor)}</span>
    </li>
  );
}

function linhaDoLancamento(l: Lancamento) {
  const rotulo = CATEGORIAS[l.categoria].rotulo;
  return <Linha key={l.id} rotulo={l.descricao ? `${rotulo}: ${l.descricao}` : rotulo}
    detalhes={[descreverCalculo(l), efeitoNaBase(l)]} valor={l.total} />;
}

/**
 * A memória de cálculo de um contracheque (RF26), na ordem de um holerite: o que entra, os
 * descontos legais com a conta de cada um, os outros descontos e o líquido. O FGTS fecha a
 * conta como nota, porque é da clínica e não sai do líquido.
 *
 * Só leitura, e sem conta nenhuma: os números e as frases vêm de `calculo.ts`, que só escreve
 * o que o servidor calculou. Quem quer mudar o resultado muda o contrato ou os lançamentos.
 */
export function MemoriaDeCalculo({ contracheque: c }: { contracheque: Contracheque }) {
  const calculo = c.calculo;
  const proventos = c.lancamentos.filter((l) => l.natureza === 'PROVENTO');
  const descontos = c.lancamentos.filter((l) => l.natureza === 'DESCONTO');
  const id = (parte: string) => `memoria-${parte}-${c.id}`;

  return (
    <div className={styles.memoria}>
      <section className={styles.grupo} aria-labelledby={id('proventos')}>
        <h4 className={styles.subtitulo} id={id('proventos')}><Simbolo nome="redeem" /> Proventos</h4>
        <ul className={styles.lancamentos}>
          <Linha rotulo="Salário base" detalhes={[`${c.cargo}, pelo contrato`]} valor={c.salarioBase} />
          {proventos.map(linhaDoLancamento)}
        </ul>
      </section>

      <section className={styles.grupo} aria-labelledby={id('legais')}>
        <h4 className={styles.subtitulo} id={id('legais')}><Simbolo nome="calculate" /> Descontos legais</h4>
        <p className={styles.nota}>
          Remuneração do mês: <strong>{reais(calculo.remuneracao)}</strong>. É a base do INSS, do imposto de renda e
          do FGTS: o salário e os adicionais, menos faltas e atrasos. Benefícios ficam de fora.
        </p>
        <ul className={styles.lancamentos}>
          {linhasLegais(calculo).map((l) => <Linha key={l.chave} rotulo={l.rotulo} detalhes={l.detalhes} valor={l.valor} />)}
        </ul>
      </section>

      {descontos.length > 0 && (
        <section className={styles.grupo} aria-labelledby={id('descontos')}>
          <h4 className={styles.subtitulo} id={id('descontos')}><Simbolo nome="money_off" /> Outros descontos</h4>
          <ul className={styles.lancamentos}>{descontos.map(linhaDoLancamento)}</ul>
        </section>
      )}

      <dl className={styles.totais}>
        <div><dt>Proventos</dt><dd>{reais(c.totalProventos)}</dd></div>
        <div><dt>Descontos legais</dt><dd>{reais(calculo.descontosLegais)}</dd></div>
        <div><dt>Outros descontos</dt><dd>{reais(calculo.descontosLancados)}</dd></div>
        <div className={styles.liquido}><dt>Líquido</dt><dd>{reais(c.valorLiquido)}</dd></div>
      </dl>

      <p className={styles.nota}>
        FGTS do mês: {numero(calculo.fgts.aliquota)}% de {reais(calculo.fgts.base)} ={' '}
        <strong>{reais(calculo.fgts.valor)}</strong>, depositados pela clínica, sem sair do líquido.{' '}
        {descreverTabelas(calculo)}
      </p>
    </div>
  );
}
