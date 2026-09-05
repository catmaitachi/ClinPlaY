import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { AlertIcon, LockIcon, ShieldIcon } from '../../../../components/ui/icons';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import { PasswordRequirements } from '../../../auth/components/PasswordRequirements/PasswordRequirements';
import { SENHA_MAX_LENGTH, SENHA_PATTERN } from '../../../auth/utils/senha';
import { RETENCAO_ANOS } from '../../constants';
import type { DesabilitacaoDeConta } from '../../hooks/useDesabilitarConta';
import type { useTrocarSenha } from '../../hooks/useTrocarSenha';
import styles from './ZonaDeRisco.module.css';

type ZonaDeRiscoProps = {
  troca: ReturnType<typeof useTrocarSenha>;
  desabilitacao: DesabilitacaoDeConta;
};

/**
 * Zona de risco: as ações que mudam ou encerram o acesso à conta.
 *
 * Fica por último e é a única parte da tela com moldura vermelha, porque é a
 * única onde um clique distraído custa caro. O vermelho aqui não é decoração:
 * ele é o aviso que o olho recebe antes de a frase ser lida, e por isso nada
 * fora daqui pode usá-lo.
 *
 * A troca de senha divide o bloco com o desabilitar por parentesco de
 * consequência, não de assunto: as duas respondem à pergunta "e se eu não
 * quiser mais esta conta como ela está".
 *
 * A ordem é a da REVERSIBILIDADE, do barato para o caro: trocar senha se desfaz
 * trocando outra vez; desabilitar se desfaz entrando de novo, mas só até o
 * coletor apagar a conta no fim do prazo de retenção. Excluir não está aqui
 * porque não existe: o usuário não exclui a própria conta neste produto.
 *
 * O formulário de senha fica FECHADO por padrão. Ninguém abre o perfil para
 * trocar senha; ela está aqui porque é onde a pessoa procura quando decide
 * trocar. Um campo de senha sempre aberto no meio da página convida ao engano e
 * empurra o resto do conteúdo para baixo em toda visita.
 *
 * O Supabase troca a senha da sessão corrente sem pedir a atual, então o que
 * protege aqui é a sessão. A confirmação existe contra erro de digitação, que
 * num campo mascarado é o engano provável.
 */
export function ZonaDeRisco({ troca, desabilitacao }: ZonaDeRiscoProps) {
  const { aberto, senha, confirmacao, senhaFocada, erro, trocada, enviando } = troca;

  return (
    <SecaoPerfil
      titulo="Zona de risco"
      icone={<AlertIcon size={18} />}
      descricao="Ações que mudam ou encerram seu acesso. Confira antes de confirmar."
    >
      <div className={styles.moldura}>
        <ul className={styles.acoes}>
          {/* Trocar senha primeiro, e não por ser a mais leve: é a única
              reversível das três. */}
          <li className={styles.acao}>
            <div className={styles.acaoTexto}>
              <h3 className={styles.acaoTitulo}>
                <LockIcon size={17} aria-hidden="true" />
                Trocar senha
              </h3>
              <p className={styles.acaoApoio}>
                A nova senha vale a partir do próximo acesso. Sua sessão atual continua aberta.
              </p>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              inline
              onClick={troca.alternar}
              aria-expanded={aberto}
              aria-controls="troca-de-senha"
            >
              {aberto ? 'Cancelar' : 'Trocar senha'}
            </Button>
          </li>

          {aberto && (
            <li className={styles.painel}>
              <form
                id="troca-de-senha"
                className={styles.formulario}
                onSubmit={(e) => void troca.handleSubmit(e)}
              >
                <div className={styles.grade}>
                  <div>
                    <PasswordField
                      label="Nova senha"
                      value={senha}
                      onChange={(e) => troca.setSenha(e.target.value)}
                      onFocus={() => troca.setSenhaFocada(true)}
                      onBlur={() => troca.setSenhaFocada(false)}
                      pattern={SENHA_PATTERN}
                      maxLength={SENHA_MAX_LENGTH}
                      autoComplete="new-password"
                      required
                    />
                    <PasswordRequirements senha={senha} focado={senhaFocada} />
                  </div>

                  <PasswordField
                    label="Repita a nova senha"
                    value={confirmacao}
                    onChange={(e) => troca.setConfirmacao(e.target.value)}
                    maxLength={SENHA_MAX_LENGTH}
                    autoComplete="new-password"
                    required
                  />
                </div>

                {erro && (
                  <Callout tom="erro" role="alert" className={styles.recado}>
                    {erro}
                  </Callout>
                )}

                {/* O botão vive numa barra própria: num contêiner largo, um
                    filho direto de coluna flex é esticado para a largura inteira
                    e vira uma faixa verde. */}
                <div className={styles.barra}>
                  <Button type="submit" variant="primary" compact inline disabled={enviando}>
                    {enviando ? 'Trocando…' : 'Confirmar nova senha'}
                  </Button>
                </div>
              </form>
            </li>
          )}

          {trocada && !aberto && (
            <li>
              <Callout tom="sucesso" className={styles.recado}>
                Senha trocada. Ela já vale para o próximo acesso.
              </Callout>
            </li>
          )}

          {/* Desabilitar é a ÚNICA saída oferecida, e "Excluir conta" saiu daqui:
              por decisão de produto o usuário não exclui a própria conta. Quem
              apaga é o coletor, sozinho, depois do prazo de retenção. Manter o
              botão de excluir seria prometer um ato que o produto decidiu não
              ter — pior que o "Em breve" que ele exibia, porque aquele ao menos
              não mentia sobre a intenção. O que a exclusão precisava dizer
              (que o fim é definitivo) passou para o texto daqui, onde ele é
              verdade e chega no momento em que importa. */}
          <li className={`${styles.acao} ${styles.acaoDestrutiva}`}>
            <div className={styles.acaoTexto}>
              <h3 className={styles.acaoTitulo}>
                <ShieldIcon size={17} aria-hidden="true" />
                Desabilitar conta
              </h3>
              <p className={styles.acaoApoio}>
                Encerra seu acesso sem apagar nada agora. Dá para reativar entrando de novo,
                e depois de {RETENCAO_ANOS} anos desabilitada a conta e o histórico são
                apagados.
              </p>
            </div>

            {/* Os dois botões da confirmação ocupam o lugar do único de antes, e a
                troca no MESMO ponto é o que diz que a linha mudou de estado —
                sem uma frase repetindo o nome que já está no título ao lado, que
                é a mesma economia da confirmação inline descrita no CLAUDE.md.

                Os dois são a peça `secondary`, e nenhum é "o vermelho": o CSS
                desta pasta já tinge de vermelho tudo que é botão aqui dentro, de
                propósito, porque a moldura promete que TUDO nela mexe no acesso
                à conta. Um "Cancelar" neutro no meio abriria uma segunda regra
                para explicar dentro de um bloco cuja força vem de ter uma só. O
                que separa os dois é a ordem e o rótulo: a saída primeiro, o ato
                por último. */}
            {desabilitacao.confirmando ? (
              <div className={styles.confirmacao}>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  inline
                  onClick={desabilitacao.cancelar}
                  disabled={desabilitacao.enviando}
                >
                  Cancelar
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  inline
                  onClick={() => void desabilitacao.confirmar()}
                  disabled={desabilitacao.enviando}
                >
                  {desabilitacao.enviando ? 'Desabilitando…' : 'Sim, desabilitar'}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                inline
                onClick={desabilitacao.pedirConfirmacao}
              >
                Desabilitar conta
              </Button>
            )}
          </li>

          {desabilitacao.erro && (
            <li>
              <Callout tom="erro" role="alert" className={styles.recado}>
                {desabilitacao.erro}
              </Callout>
            </li>
          )}
        </ul>
      </div>
    </SecaoPerfil>
  );
}
