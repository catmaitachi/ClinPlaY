import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { AlertIcon, LockIcon, ShieldIcon } from '../../../../components/ui/icons';
import { PasswordRequirements } from '../../../auth/components/PasswordRequirements/PasswordRequirements';
import { SENHA_MAX_LENGTH, SENHA_PATTERN } from '../../../auth/utils/senha';
import type { useTrocarSenha } from '../../hooks/useTrocarSenha';
import styles from './ZonaDeRisco.module.css';

type ZonaDeRiscoProps = {
  troca: ReturnType<typeof useTrocarSenha>;
};

/**
 * Zona de risco: as ações que mudam ou encerram o acesso à conta.
 *
 * Fica por último e é a única parte da tela com moldura vermelha, porque é a
 * única onde um clique distraído custa caro. O vermelho aqui não é decoração:
 * ele é o aviso que o olho recebe antes de a frase ser lida, e por isso nada
 * fora daqui pode usá-lo.
 *
 * A troca de senha divide o bloco com as ações destrutivas por parentesco de
 * consequência, não de assunto: as três respondem à pergunta "e se eu não
 * quiser mais esta conta como ela está". Ela vem primeiro por ser a única
 * reversível.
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
export function ZonaDeRisco({ troca }: ZonaDeRiscoProps) {
  const { aberto, senha, confirmacao, senhaFocada, erro, trocada, enviando } = troca;

  return (
    <section className={styles.secao} aria-labelledby="perfil-zona-de-risco">
      <div className={styles.moldura}>
        <div className={styles.cabecalho}>
          <span className={styles.marca} aria-hidden="true">
            <AlertIcon size={20} />
          </span>
          <div>
            <h2 id="perfil-zona-de-risco" className={styles.titulo}>
              Zona de risco
            </h2>
            <p className={styles.apoio}>
              Ações que mudam ou encerram seu acesso. Confira antes de confirmar.
            </p>
          </div>
        </div>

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

          {/* As duas ações destrutivas ainda não têm endpoint no Spring, e um
              botão que abre um diálogo para no fim não fazer nada é pior que um
              botão desligado. Ficam visíveis e inertes, com o motivo dito em
              voz alta: quem chega aqui procurando por elas para de procurar. */}
          <li className={`${styles.acao} ${styles.acaoDestrutiva}`}>
            <div className={styles.acaoTexto}>
              <h3 className={styles.acaoTitulo}>
                <ShieldIcon size={17} aria-hidden="true" />
                Desabilitar conta
              </h3>
              <p className={styles.acaoApoio}>
                Suspende o acesso e esconde seu perfil, sem apagar nada. Dá para voltar atrás.
              </p>
            </div>

            <Button type="button" variant="secondary" size="sm" inline disabled>
              Em breve
            </Button>
          </li>

          <li className={`${styles.acao} ${styles.acaoDestrutiva}`}>
            <div className={styles.acaoTexto}>
              <h3 className={styles.acaoTitulo}>
                <AlertIcon size={17} aria-hidden="true" />
                Excluir conta
              </h3>
              <p className={styles.acaoApoio}>
                Encerra a conta e o histórico ligado a ela. Não dá para desfazer.
              </p>
            </div>

            <Button type="button" variant="secondary" size="sm" inline disabled>
              Em breve
            </Button>
          </li>
        </ul>
      </div>
    </section>
  );
}
