import { Callout } from '../../../../components/ui/Callout/Callout';
import { PaginaDocumento } from '../../components/PaginaDocumento/PaginaDocumento';

/**
 * Política de privacidade.
 *
 * O conteúdo abaixo descreve o que o produto **de fato** coleta hoje, lido do
 * modelo e do fluxo de cadastro, e não uma política genérica. O aviso no topo é
 * honesto de propósito: até um advogado revisar, este texto é uma descrição
 * técnica do tratamento de dados, não o documento jurídico definitivo, e fingir
 * o contrário num produto que toca dado de saúde seria pior que não ter página
 * nenhuma.
 */
export function PrivacidadePage() {
  return (
    <PaginaDocumento
      titulo="Privacidade"
      resumo="O que o ClinPlaY coleta, por que coleta, onde guarda e como você pede para apagar."
    >
      <Callout tom="aviso" titulo="Documento em revisão">
        Este texto descreve o tratamento de dados como ele funciona hoje no produto. A versão
        jurídica definitiva, revisada à luz da LGPD, ainda está em preparação. Enquanto isso, o
        que está escrito aqui é o que o sistema realmente faz.
      </Callout>

      <h2>O que coletamos</h2>
      <p>
        No cadastro, pedimos nome completo, e-mail, telefone e data de nascimento. A foto de
        perfil é opcional. De quem se cadastra como fisioterapeuta, pedimos também o número de
        registro profissional, a especialidade e o conselho.
      </p>
      <p>
        Não pedimos CPF no formulário. Quando a verificação junto ao conselho existir, ela virá da
        validação oficial, e não de um campo digitado.
      </p>

      <h2>Onde os dados ficam</h2>
      <ul>
        <li>
          E-mail, senha e sessão ficam no Supabase Auth, que é quem autentica você. A senha nunca
          passa pelos nossos servidores em texto legível.
        </li>
        <li>Perfil, papel e dados profissionais ficam no nosso banco Postgres.</li>
        <li>
          A foto de perfil fica num bucket de arquivos, sob um endereço público. Se você prefere
          não ter foto pública, basta não enviar nenhuma.
        </li>
      </ul>

      <h2>O que fazemos com eles</h2>
      <p>
        Identificar você, decidir o que sua conta pode acessar e permitir que fisioterapeuta e
        paciente se reconheçam dentro de um tratamento. Não vendemos dado a ninguém e não usamos
        seus dados para publicidade.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Nome, telefone, data de nascimento e foto você mesmo corrige, a qualquer momento, na tela
        de perfil. Para pedir uma cópia dos seus dados, corrigir o que não é editável ali ou
        encerrar a conta, escreva para{' '}
        <a href="mailto:suporte@clinplay.com.br">suporte@clinplay.com.br</a>.
      </p>
    </PaginaDocumento>
  );
}
