import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { CouncilIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import { FormularioConselho } from './FormularioConselho';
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
 * O formulário, a tabela e a linha da tabela viraram componentes próprios depois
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
  const { conselhos, carregando, erroCarga, aberto } = admin;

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

        <Button type="button" variant="primary" size="sm" inline onClick={admin.abrirCriacao}>
          Novo conselho
        </Button>
      </header>

      {erroCarga && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {erroCarga}
        </Callout>
      )}

      {aberto && <FormularioConselho admin={admin} />}

      {/* O RETÂNGULO da estatística. Ele mede TODOS os conselhos, e não os
          filtrados: filtro é recorte de trabalho da lista, e mudar a base de
          comparação junto faria a altura das colunas dizer uma coisa diferente a
          cada letra digitada na busca. */}
      <div className={styles.cartaoGrafico}>
        <div className={styles.graficoCabecalho}>
          <h3 className={styles.blocoTitulo}>Fisioterapeutas por conselho</h3>

          <div className={styles.numeros}>
            <p className={styles.numero}>
              <strong>{admin.total}</strong>
              <span>{admin.total === 1 ? 'conselho' : 'conselhos'}</span>
            </p>
            <p className={styles.numero}>
              <strong>{admin.totalFisioterapeutas}</strong>
              <span>{admin.totalFisioterapeutas === 1 ? 'fisioterapeuta' : 'fisioterapeutas'}</span>
            </p>
          </div>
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
