import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { AlertIcon, LockIcon, LogoutIcon, ShieldIcon } from '../../../../components/ui/icons';
import { useAuth } from '../../../auth/useAuth';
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
 * Sair e trocar senha dividem o bloco com as ações destrutivas por parentesco de
 * consequência, não de assunto: as quatro respondem à pergunta "e se eu não
 * quiser mais esta conta como ela está".
 *
 * ---- A ordem é a da reversibilidade ----
 *
 * Sair (custa uma senha digitada de novo), trocar senha (reversível trocando
 * outra vez), desabilitar (reversível pelo suporte) e excluir (definitivo). É a
 * ordem que faz o olho descer do barato para o caro, e é a mesma que decide qual
 * aviso o diálogo de confirmação vai precisar dar quando as duas últimas
 * existirem.
 *
 * ---- Só os botões ----
 *
 * Cada ação já teve título, ícone e um parágrafo de apoio, num cartão próprio. O
 * bloco ficava do tamanho de uma seção inteira para oferecer três cliques, e o
 * parágrafo repetia o que o rótulo do botão já dizia ("Excluir conta" / "Encerra
 * a conta"). Texto que parafraseia o botão logo ao lado não informa, atrasa.
 *
 * Sobrou o essencial: os botões, cada um com o ícone que diz o peso da ação, e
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
  const { sair } = useAuth();
  const [saindo, setSaindo] = useState(false);
  const [erroSaida, setErroSaida] = useState('');

  /* Sem `try/finally`: quando o `sair` dá certo, esta árvore inteira desmonta,
     porque o `ProtectedRoute` deixa de encontrar sessão e redireciona. Não há a
     quem devolver o botão. O `catch` cobre o único caminho em que ela sobrevive,
     que é a falha, e aí o botão precisa voltar. De quebra, sem `finally` o
     componente continua compilado pelo React Compiler. */
  const aoSair = () => {
    setSaindo(true);
    setErroSaida('');
    void sair().catch(() => {
      setSaindo(false);
      setErroSaida('Não foi possível sair agora. Tente de novo.');
    });
  };

  return (
    <SecaoPerfil
      titulo="Zona de risco"
      icone={<AlertIcon size={18} />}
    >
      <div className={styles.moldura}>
        <div className={styles.acoes}>
          {/* A zona é ordenada por REVERSIBILIDADE, do barato para o definitivo,
              e sair é o primeiro degrau: o custo de um clique distraído aqui é
              digitar a senha de novo. Ele pertence à zona porque responde à
              mesma pergunta que as outras três ("e se eu não quiser mais esta
              conta como ela está"), e leva a mesma tinta vermelha delas porque a
              moldura promete que TUDO ali dentro mexe no acesso à conta; um
              botão neutro no meio abriria uma segunda regra para explicar. */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            inline
            onClick={aoSair}
            disabled={saindo}
          >
            <LogoutIcon size={17} aria-hidden="true" />
            {saindo ? 'Saindo…' : 'Sair da conta'}
          </Button>

          {/* Trocar senha em segundo: é a última das reversíveis. */}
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

        {erroSaida && (
          <Callout tom="erro" role="alert" className={styles.recado}>
            {erroSaida}
          </Callout>
        )}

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
