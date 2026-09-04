import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { AlertIcon, LockIcon, ShieldIcon } from '../../../../components/ui/icons';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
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
 * ---- Só os botões ----
 *
 * Cada ação já teve título, ícone e um parágrafo de apoio, num cartão próprio. O
 * bloco ficava do tamanho de uma seção inteira para oferecer três cliques, e o
 * parágrafo repetia o que o rótulo do botão já dizia ("Excluir conta" / "Encerra
 * a conta"). Texto que parafraseia o botão logo ao lado não informa, atrasa.
 *
 * Sobrou o essencial: três botões, cada um com o ícone que diz o peso da ação, e
 * UMA linha para o que o botão não consegue dizer sozinho, que é o motivo de dois
 * deles estarem desligados. Uma linha para a zona toda, no lugar de uma por ação.
 *
 * O que o parágrafo fazia de útil (avisar que desabilitar é reversível e excluir
 * não) volta no momento em que importa: no diálogo de confirmação, quando as duas
 * ações existirem. Aviso lido meses antes do clique não protege ninguém.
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
    <SecaoPerfil
      titulo="Zona de risco"
      icone={<AlertIcon size={18} />}
    >
      <div className={styles.moldura}>
        <div className={styles.acoes}>
          {/* Trocar senha primeiro, e não por ser a mais leve: é a única
              reversível das três. */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            inline
            onClick={troca.alternar}
            aria-expanded={aberto}
            aria-controls="troca-de-senha"
          >
            <LockIcon size={17} aria-hidden="true" />
            {aberto ? 'Cancelar troca' : 'Trocar senha'}
          </Button>

          {/* As duas destrutivas ainda não têm endpoint no Spring, e um botão que
              abre um diálogo para no fim não fazer nada é pior que um botão
              desligado. Ficam visíveis e inertes: quem chega aqui procurando por
              elas para de procurar. */}
          <Button type="button" variant="secondary" size="sm" inline disabled>
            <ShieldIcon size={17} aria-hidden="true" />
            Desabilitar conta
          </Button>

          <Button type="button" variant="secondary" size="sm" inline disabled>
            <AlertIcon size={17} aria-hidden="true" />
            Excluir conta
          </Button>
        </div>

        {/* A única linha de prosa da zona, e ela diz o que nenhum botão diz de si
            mesmo: por que dois estão apagados. */}
        <p className={styles.nota}>Desabilitar e excluir conta chegam em breve.</p>

        {aberto && (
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

            {/* O botão vive numa barra própria: num contêiner largo, um filho
                direto de coluna flex é esticado para a largura inteira e vira uma
                faixa verde. */}
            <div className={styles.barra}>
              <Button type="submit" variant="primary" compact inline disabled={enviando}>
                {enviando ? 'Trocando…' : 'Confirmar nova senha'}
              </Button>
            </div>
          </form>
        )}

        {trocada && !aberto && (
          <Callout tom="sucesso" className={styles.recado}>
            Senha trocada. Ela já vale para o próximo acesso.
          </Callout>
        )}
      </div>
    </SecaoPerfil>
  );
}
