import type { ReactNode } from 'react';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { descreverTabelas, efeitoNaBase, linhasLegais } from '../../calculo';
import { CATEGORIAS } from '../../constants';
import { descreverCalculo, numero, reais } from '../../formato';
import type { Contracheque, Lancamento } from '../../types';
import styles from './MemoriaDaConta.module.css';

type LinhaProps = { rotulo: string; detalhes: readonly (string | null)[]; valor: number; sinal?: 'mais' | 'menos' };

/** Uma linha do extrato: o que é e de onde veio à esquerda, o valor à direita. */
function Linha({ rotulo, detalhes, valor, sinal }: LinhaProps) {
  const ditos = detalhes.filter((d): d is string => Boolean(d));
  return (
    <li className={styles.linha}>
      <span className={styles.texto}>
        <span className={styles.rotulo}>{rotulo}</span>
        {ditos.map((d) => (
          <span key={d} className={styles.detalhe}>
            {d}
          </span>
        ))}
      </span>
      <Valor valor={valor} sinal={sinal} />
    </li>
  );
}

function Grupo({ icone, titulo, children }: { icone: NomeSimbolo; titulo: string; children: ReactNode }) {
  return (
    <section className={styles.grupo}>
      <h3 className={styles.titulo}>
        <Simbolo nome={icone} tamanho={1.05} className={styles.iconeDoTitulo} />
        {titulo}
      </h3>
      {children}
    </section>
  );
}

function linhaDoLancamento(l: Lancamento) {
  const rotulo = CATEGORIAS[l.categoria].rotulo;
  return (
    <Linha
      key={l.id}
      rotulo={l.descricao ? `${rotulo}: ${l.descricao}` : rotulo}
      detalhes={[descreverCalculo(l), efeitoNaBase(l)]}
      valor={l.total}
      sinal={l.natureza === 'DESCONTO' ? 'menos' : 'mais'}
    />
  );
}

/**
 * A conta de um contracheque (RF26), na ordem de um holerite: o que entra, os descontos
 * legais com a conta de cada um, os outros descontos e o líquido. O FGTS fecha como nota,
 * porque é da clínica e não sai do líquido.
 *
 * Só leitura e sem conta nenhuma: os números e as frases vêm de `calculo.ts`, que só
 * escreve o que o servidor calculou (lógica da Laura, branch `financeiroGerente`). Mudar o
 * resultado é mudar o contrato ou os lançamentos.
 */
export function MemoriaDaConta({ contracheque: c }: { contracheque: Contracheque }) {
  const calculo = c.calculo;
  const proventos = c.lancamentos.filter((l) => l.natureza === 'PROVENTO');
  const descontos = c.lancamentos.filter((l) => l.natureza === 'DESCONTO');

  return (
    <div className={styles.memoria}>
      <Grupo icone="redeem" titulo="Proventos">
        <ul className={styles.lista}>
          <Linha rotulo="Salário base" detalhes={[`${c.cargo}, pelo contrato`]} valor={c.salarioBase} />
          {proventos.map(linhaDoLancamento)}
        </ul>
      </Grupo>

      <Grupo icone="calculate" titulo="Descontos legais">
        <p className={styles.nota}>
          A base é a remuneração do mês, {reais(calculo.remuneracao)}: o salário e os adicionais, menos faltas e atrasos. Benefícios ficam de fora.
        </p>
        <ul className={styles.lista}>
          {linhasLegais(calculo).map((l) => (
            <Linha key={l.chave} rotulo={l.rotulo} detalhes={l.detalhes} valor={l.valor} sinal="menos" />
          ))}
        </ul>
      </Grupo>

      {descontos.length > 0 && (
        <Grupo icone="money_off" titulo="Outros descontos">
          <ul className={styles.lista}>{descontos.map(linhaDoLancamento)}</ul>
        </Grupo>
      )}

      <dl className={styles.totais}>
        <div>
          <dt>Proventos</dt>
          <dd><Valor valor={c.totalProventos} sinal="mais" /></dd>
        </div>
        <div>
          <dt>Descontos legais</dt>
          <dd><Valor valor={calculo.descontosLegais} sinal="menos" /></dd>
        </div>
        <div>
          <dt>Outros descontos</dt>
          <dd><Valor valor={calculo.descontosLancados} sinal="menos" /></dd>
        </div>
        <div className={styles.liquido}>
          <dt>Líquido</dt>
          <dd><Valor valor={c.valorLiquido} destaque /></dd>
        </div>
      </dl>

      <p className={styles.nota}>
        FGTS do mês: {numero(calculo.fgts.aliquota)}% de {reais(calculo.fgts.base)}, {reais(calculo.fgts.valor)}, depositados pela clínica sem sair do
        líquido. {descreverTabelas(calculo)}
      </p>
    </div>
  );
}
