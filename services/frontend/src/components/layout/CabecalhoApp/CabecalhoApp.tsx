import type { ReactNode } from 'react';
import { MenuUsuario } from './MenuUsuario';
import styles from './CabecalhoApp.module.css';

type CabecalhoAppProps = {
  /**
   * O lado ESQUERDO, e ele é uma fenda de propósito.
   *
   * Hoje o administrador põe só a marca ali, mas isso não é regra: cada papel
   * chega a esta casca com uma necessidade diferente — o fisioterapeuta vai querer
   * a clínica em que está atendendo, o paciente talvez o tratamento em curso. Um
   * componente que decidisse o conteúdo por papel viraria um `switch` que cresce a
   * cada tela nova; a fenda deixa a decisão com quem tem o contexto.
   */
  children: ReactNode;
  nome: string;
  papel: string;
  avatar?: string;
  onSair: () => void;
};

/**
 * Cabeçalho das telas logadas.
 *
 * ---- Um só, para todas elas ----
 *
 * O painel e a administração escreviam o próprio cabeçalho, com a marca, o papel e
 * os mesmos dois destinos em ordens diferentes. Dois cabeçalhos que fazem a mesma
 * coisa divergem na primeira mudança, e é sempre o segundo que ninguém lembra de
 * abrir — a mesma razão pela qual `/login` e `/cadastro` deixaram de existir.
 *
 * ---- A pílula é a mesma linguagem da landing ----
 *
 * Mesma largura de conteúdo, mesma goteira, mesma folga uniforme por dentro e o
 * mesmo recuo ótico da marca. O que MUDA é o comportamento, e a diferença tem
 * motivo: na landing a pílula se forma na rolagem, porque lá ela é chrome sobre uma
 * página de apresentação que precisa aparecer inteira no topo; aqui ela é a moldura
 * fixa de uma ferramenta, e ferramenta não pisca ao rolar.
 *
 * ---- O papel saiu da barra e foi para dentro do menu ----
 *
 * Ele era uma etiqueta em caixa alta ao lado dos botões, ocupando a barra em toda
 * tela para dizer uma coisa que se consulta uma vez. Dentro do menu, ele responde
 * à pergunta no momento em que ela é feita, que é quando a pessoa abre a própria
 * conta.
 */
export function CabecalhoApp({ children, nome, papel, avatar, onSair }: CabecalhoAppProps) {
  return (
    <header className={styles.faixa}>
      <div className={styles.pilula}>
        <div className={styles.esquerda}>{children}</div>
        <MenuUsuario nome={nome} papel={papel} avatar={avatar} onSair={onSair} />
      </div>
    </header>
  );
}
