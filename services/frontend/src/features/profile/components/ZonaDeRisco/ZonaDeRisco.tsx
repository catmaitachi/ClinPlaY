import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PasswordField } from '../../../../components/ui/PasswordField/PasswordField';
import { AlertIcon, LockIcon, LogoutIcon, ShieldIcon } from '../../../../components/ui/icons';
import { useAuth } from '../../../auth/useAuth';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import { PasswordRequirements } from '../../../auth/components/PasswordRequirements/PasswordRequirements';
import { SENHA_MAX_LENGTH, SENHA_PATTERN } from '../../../auth/utils/senha';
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
 * Sair, trocar senha e desabilitar dividem o bloco por parentesco de
 * consequência, não de assunto: as três respondem à pergunta "e se eu não
 * quiser mais esta conta como ela está". "Excluir conta" não está aqui porque
 * não existe, por decisão de produto: quem apaga de verdade é um coletor,
 * sozinho, depois do prazo de retenção — o usuário não exclui a própria conta
 * neste produto.
 *
 * ---- A ordem é a da REVERSIBILIDADE ----
 *
 * Sair (custa uma senha digitada de novo), trocar senha (reversível trocando
 * outra vez) e desabilitar (reversível entrando de novo, mas só até o coletor
 * apagar a conta no fim do prazo de retenção). É a ordem que faz o olho descer
 * do barato para o caro.
 *
 * ---- Só os botões ----
 *
 * Cada ação já teve título, ícone e um parágrafo de apoio, num cartão próprio. O
 * bloco ficava do tamanho de uma seção inteira para oferecer três cliques, e o
 * parágrafo repetia o que o rótulo do botão já dizia ("Desabilitar conta" /
 * "Encerra seu acesso"). Texto que parafraseia o botão logo ao lado não informa,
 * atrasa.
 *
 * O que o parágrafo fazia de útil (avisar até quando dá para voltar atrás) volta
 * no momento em que importa: na confirmação inline do desabilitar, e depois na
 * tela de reativar, com a data exata. Aviso lido meses antes do clique não
 * protege ninguém.
 *
 * ---- Sair leva a mesma tinta vermelha das outras ----
 *
 * A moldura promete que TUDO ali dentro mexe no acesso à conta; um botão neutro
 * no meio abriria uma segunda regra para explicar dentro de um bloco cuja força
 * vem de ter uma só. O handler dele não usa `try/finally`: quando o `sair` dá
 * certo, o `ProtectedRoute` deixa de encontrar sessão e a árvore inteira
 * desmonta, então não há a quem devolver o botão. O `catch` cobre o único
 * caminho em que ela sobrevive, que é a falha.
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
  const { sair } = useAuth();
  const [saindo, setSaindo] = useState(false);
  const [erroSaida, setErroSaida] = useState('');

  const aoSair = () => {
    setSaindo(true);
    setErroSaida('');
    void sair().catch(() => {
      setSaindo(false);
      setErroSaida('Não foi possível sair agora. Tente de novo.');
    });
  };

  return (
    <SecaoPerfil titulo="Zona de risco" icone={<AlertIcon size={18} />}>
      <div className={styles.moldura}>
        <div className={styles.acoes}>
          {/* A zona é ordenada por REVERSIBILIDADE, do barato para o definitivo,
              e sair é o primeiro degrau: o custo de um clique distraído aqui é
              digitar a senha de novo. */}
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

          {/* Os dois botões da confirmação ocupam o lugar do único de antes, e a
              troca no MESMO ponto é o que diz que a ação mudou de estado — sem
              uma frase repetindo o nome que já está no rótulo ao lado, que é a
              mesma economia da confirmação inline descrita no CLAUDE.md.

              Os dois são a peça `secondary`, e nenhum é "o vermelho": o CSS
              desta pasta já tinge de vermelho tudo que é botão da zona, de
              propósito, porque a moldura promete que TUDO nela mexe no acesso à
              conta. Um "Cancelar" neutro no meio abriria uma segunda regra para
              explicar dentro de um bloco cuja força vem de ter uma só. O que
              separa os dois é a ordem e o rótulo: a saída primeiro, o ato por
              último. */}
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
              <ShieldIcon size={17} aria-hidden="true" />
              Desabilitar conta
            </Button>
          )}
        </div>

        {erroSaida && (
          <Callout tom="erro" role="alert" className={styles.recado}>
            {erroSaida}
          </Callout>
        )}

        {desabilitacao.erro && (
          <Callout tom="erro" role="alert" className={styles.recado}>
            {desabilitacao.erro}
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
