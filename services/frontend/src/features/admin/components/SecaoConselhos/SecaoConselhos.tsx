import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { CouncilIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import { TabelaConselhos } from './TabelaConselhos';
import { rotuloConselho } from './rotulo';
import styles from './SecaoConselhos.module.css';

type SecaoConselhosProps = {
  admin: AdminConselhos;
};

/**
 * A área de conselhos: cabeçalho, estatística num retângulo e a lista embaixo.
 *
 * ---- Por que a estatística vem primeiro ----
 *
 * Quem abre uma tela de administração chega para responder "como está", e só
 * depois para mexer. Pôr a lista primeiro obrigaria a rolar para ver o resumo que
 * deveria ter aberto a leitura — e o gráfico aqui não é enfeite: ele é o único
 * lugar do sistema que mostra a distribuição dos profissionais pelos conselhos,
 * que é o que diz se um conselho novo faz falta.
 *
 * ---- Esta função só COMPÕE ----
 *
 * O formulário de criação, a tabela e a linha viraram componentes próprios depois
 * de o React Doctor apontar complexidade de fluxo e tamanho aqui. Eles não são
 * fatias arbitrárias de tela: cada um SOME COM RAMIFICAÇÕES — o formulário está
 * atrás de um `aberto`, a tabela carrega os três estados de "não há tabela"
 * (carregando, nada cadastrado, nada encontrado) e a linha carrega os dois modos
 * dela, normal e confirmando, mais a existência do botão de excluir. É o mesmo
 * teste que o `DiscoAvatar` passou e que uma quebra em `<Cabecalho />` e
 * `<Corpo />` não passaria.
 *
 * Todos recebem o hook inteiro, e é isso que torna a divisão vantajosa: com uma
 * dúzia de `value`/`onChange` como props, o fluxo de dados ficaria pior que o
 * problema que a divisão resolve. Foi por essa razão que o `CadastroForm` NÃO foi
 * quebrado; aqui o objeto único já existe.
 */
export function SecaoConselhos({ admin }: SecaoConselhosProps) {
  const { conselhos, carregando, erroCarga } = admin;

  return (
    <section id="conselhos" className={styles.secao} aria-labelledby="conselhos-titulo">
      <header className={styles.cabecalho}>
        <span className={styles.icone} aria-hidden="true">
          <CouncilIcon size={20} />
        </span>

        <div className={styles.titulos}>
          <h2 id="conselhos-titulo" className={styles.titulo}>
            Conselhos
          </h2>
          <p className={styles.subtitulo}>
            A lista que o fisioterapeuta escolhe no cadastro. Mexer aqui muda o que ele vê.
          </p>
        </div>

      </header>

      {erroCarga && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {erroCarga}
        </Callout>
      )}

      {/* O RETÂNGULO da estatística. Ele mede TODOS os conselhos, e não os
          filtrados: filtro é recorte de trabalho da lista, e mudar a base de
          comparação junto faria a altura das colunas dizer uma coisa diferente a
          cada letra digitada na busca. */}
      <div className={styles.cartaoGrafico}>
        {/* Título de verdade e UMA frase de resumo, não um rótulo em caixa alta
            com dois números soltos ao lado.

            A versão anterior punha "FISIOTERAPEUTAS POR CONSELHO" pequeno e
            apagado à esquerda e "8 conselhos 119 fisioterapeutas" grande e escuro
            à direita: o que parecia título era a legenda, o que parecia legenda
            era o título, e os dois pares de número colavam num amontoado que o
            olho tinha de separar sozinho.

            Uma frase resolve as duas coisas. Ela se lê inteira, e diz mais que os
            fragmentos: "119 em 8" é a razão entre os dois, que era justamente o
            que dois números lado a lado obrigavam a calcular de cabeça. */}
        <div className={styles.graficoCabecalho}>
          <h3 className={styles.graficoTitulo}>Fisioterapeutas por conselho</h3>

          <p className={styles.graficoResumo}>
            <strong>{admin.totalFisioterapeutas}</strong>{' '}
            {admin.totalFisioterapeutas === 1 ? 'profissional' : 'profissionais'} em{' '}
            <strong>{admin.total}</strong> {admin.total === 1 ? 'conselho' : 'conselhos'}
          </p>
        </div>

        {carregando ? (
          <p className={styles.carregando}>Carregando…</p>
        ) : (
          <BarChart
            unidade="fisioterapeutas"
            vazio="Nenhum conselho cadastrado ainda."
            dados={conselhos.map((c) => ({
              id: c.id,
              /* Só a região embaixo da coluna; o nome inteiro está na lista. */
              rotulo: c.numero,
              detalhe: c.uf,
              descricao: rotuloConselho(c.nome, c.numero),
              valor: c.fisioterapeutas,
            }))}
          />
        )}
      </div>

      <TabelaConselhos admin={admin} />
    </section>
  );
}
