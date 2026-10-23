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
  /** O retrato acompanha a rolagem colado no topo (o padrão) ou rola com a página, como no paciente. */
  retratoFixo?: boolean;
};

/**
 * Cabeçalho das telas logadas.
 *
 * ---- Um só, para todas elas ----
 *
 * O painel e a administração escreviam o próprio, com a marca, o papel e os mesmos
 * dois destinos em ordens diferentes. Dois cabeçalhos que fazem a mesma coisa
 * divergem na primeira mudança, e é sempre o segundo que ninguém lembra de abrir —
 * a mesma razão pela qual `/login` e `/cadastro` deixaram de existir.
 *
 * ---- Sem pílula, e o motivo é que só UMA peça fica ----
 *
 * Ele já foi uma pílula, como a da landing. Casca de chrome existe para segurar o
 * que flutua, e aqui só o avatar flutua: a marca rola com a página, como qualquer
 * outro conteúdo do topo. Uma pílula em volta dos dois prometeria que a barra
 * inteira acompanha a rolagem, e ela não acompanha — o material anunciava um
 * comportamento que a peça não tem.
 *
 * O que sobra é o que sempre foi: a marca alinhada à goteira, no mesmo tamanho da
 * landing, e o retrato flutuando na outra ponta da mesma coluna.
 *
 * ---- O retrato é STICKY, não `fixed`, e isso é correção de um defeito real ----
 *
 * Ele precisa parar exatamente na borda direita da COLUNA de conteúdo, não na da
 * janela. Com `position: fixed` isso dependeria do bloco de contenção inicial, e
 * ali mora a armadilha: um contêiner de rolagem horizontal em qualquer lugar da
 * página infla esse bloco, e o elemento fixo herda a largura inflada. Foi o que
 * aconteceu no mobile — o gráfico de colunas rola por dentro, a página passou a
 * medir 647px de bloco de contenção numa janela de 390, e o retrato foi parar 233px
 * fora da tela. Um `<div>` fixo cru, criado na mão, media os mesmos 647: o defeito
 * não era do trilho, era da premissa.
 *
 * `sticky` resolve porque é layout de FLUXO NORMAL: o trilho recebe a largura do
 * pai como qualquer outro bloco, e a colagem só entra depois. Ele tem altura zero
 * para não empurrar nada, e gruda enquanto o bloco da página estiver à vista — que
 * é a página inteira.
 *
 * Ele não intercepta o ponteiro; só o retrato o faz.
 */
export function CabecalhoApp({ children, nome, papel, avatar, onSair, retratoFixo = true }: CabecalhoAppProps) {
  return (
    <>
      {/* A camada do retrato vem ANTES da faixa: com altura zero ela não ocupa
          linha, e vindo primeiro o `top: 0` da colagem parte do topo da página, e
          não de onde a faixa termina. */}
      <div className={styles.trilhoFixo} data-solto={!retratoFixo || undefined}>
        <div className={styles.trilho}>
          <MenuUsuario nome={nome} papel={papel} avatar={avatar} onSair={onSair} />
        </div>
      </div>

      <header className={styles.faixa}>
        <div className={styles.esquerda}>{children}</div>
      </header>
    </>
  );
}
