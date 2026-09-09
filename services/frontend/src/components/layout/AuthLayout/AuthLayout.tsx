import type { ReactNode } from 'react';
import styles from './AuthLayout.module.css';

type AuthLayoutProps = {
  /** Conteúdo da tela: o formulário e o cabeçalho dele. */
  children: ReactNode;
};

/**
 * Layout das telas de conta que sobraram: verificação de e-mail, completar
 * perfil, conta em análise, recuperação e redefinição de senha.
 *
 * ---- Coluna centrada, e não mais 40/60 com banner ----
 *
 * Ele nasceu para o login e o cadastro, onde o banner de 60% fazia sentido: era
 * a primeira tela de quem ainda estava decidindo, e a coluna de venda ao lado do
 * formulário é o padrão do gênero. Essas duas telas deixaram de existir em
 * 04/09/2026 (o cartão da landing é a porta única), e as cinco que ficaram têm
 * outra natureza: são etapas de um funil que a pessoa JÁ entrou.
 *
 * Vender para quem já comprou é ruído. Pior: "Confirme seu e-mail e comece a
 * jogar" ao lado de um campo de seis dígitos rouba a atenção do único ato que a
 * tela pede. Cada uma delas tem um propósito só, e a forma certa para isso é uma
 * coluna centrada, sem nada disputando o olho.
 *
 * Saiu junto o `view-transition-name: auth-form`, que existia para o deslize
 * entre login e cadastro, e o componente `AuthBanner`, que ficou sem nenhum dono.
 *
 * ---- Sem cartão branco por baixo ----
 *
 * O fundo é `--cp-bg`, e o conteúdo se apoia direto nele. Não é economia de
 * caixa: os campos são POÇOS neomórficos, e o relevo do sistema nasce de uma
 * sombra clara mais uma escura sobre um fundo médio. Sobre branco a sombra clara
 * some e sobra meia sombra suja, que é a mesma razão pela qual a página de perfil
 * troca o botão `neu` pelo `secondary`. A versão anterior punha o painel do
 * formulário em `--cp-surface` no desktop e em transparente no mobile, então o
 * mesmo campo tinha dois materiais dependendo da largura da tela.
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      {/* Primeiro elemento focável da página: quem navega por teclado cai direto
          no formulário. Mesma peça da landing e das páginas de texto. */}
      <a href="#formulario" className="skip-link">
        Pular para o formulário
      </a>

      <main id="formulario" className={styles.coluna}>
        {children}
      </main>
    </div>
  );
}
