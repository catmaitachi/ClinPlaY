import { Callout } from '../../../../components/ui/Callout/Callout';
import { PaginaDocumento } from '../../components/PaginaDocumento/PaginaDocumento';

/**
 * Termos de uso.
 *
 * Curto de propósito. Escrever cláusula que ninguém validou, num produto de
 * saúde, é pior que dizer com todas as letras que o documento está em
 * preparação: o texto longo passa a impressão de que alguém já pensou no
 * assunto. O que está aqui é o que dá para afirmar com honestidade hoje.
 */
export function TermosPage() {
  return (
    <PaginaDocumento
      titulo="Termos de uso"
      resumo="As regras de uso da plataforma e os limites do que ela faz."
    >
      <Callout tom="aviso" titulo="Documento em preparação">
        Os termos definitivos ainda estão sendo redigidos. Esta página existe para deixar claro,
        desde já, o ponto que mais importa saber antes de usar a plataforma.
      </Callout>

      <h2>O ClinPlaY não substitui atendimento</h2>
      <p>
        A plataforma organiza e acompanha um tratamento prescrito por um profissional. Ela não
        avalia, não diagnostica e não prescreve. Quem decide o que você deve fazer é o seu
        fisioterapeuta, e nenhuma tela daqui substitui uma consulta.
      </p>

      <h2>Sua conta é sua</h2>
      <p>
        Não compartilhe sua senha. Se achar que alguém entrou na sua conta, troque a senha na tela
        de perfil e escreva para{' '}
        <a href="mailto:suporte@clinplay.com.br">suporte@clinplay.com.br</a>.
      </p>

      <h2>Contas profissionais</h2>
      <p>
        Quem se cadastra como fisioterapeuta declara ser habilitado e responde pelo registro que
        informou. A verificação junto ao conselho é automática e acontece depois do cadastro.
      </p>

      <h2>Dúvidas</h2>
      <p>
        Qualquer coisa sobre estes termos:{' '}
        <a href="mailto:contato@clinplay.com.br">contato@clinplay.com.br</a>.
      </p>
    </PaginaDocumento>
  );
}
