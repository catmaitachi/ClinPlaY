import { useEffect, useId, useState } from 'react';
import { CadastroForm } from '../../../auth/components/CadastroForm';
import { LoginForm } from '../../../auth/components/LoginForm';
import styles from './AuthCard.module.css';

type Modo = 'criar' | 'entrar';

/**
 * Cartão de cadastro e login da landing.
 *
 * Aqui só existe a casca: as duas abas e a moldura. A escolha do perfil e a foto
 * ficam na primeira linha do próprio cadastro, lado a lado (`PerfilEImagem`),
 * porque respondem à mesma pergunta e são os únicos campos que não são texto
 * digitado.
 *
 * Os formulários são exatamente os mesmos das telas `/cadastro` e `/login`
 * (`CadastroForm` e `LoginForm`), com todos os campos, máscaras, validações,
 * requisitos de senha, avatar e campos de conselho. Nada é reimplementado, então
 * nada pode divergir depois.
 *
 * A troca de aba é animada em duas partes que contam a mesma história: a
 * pastilha verde desliza até a aba escolhida, e o formulário entra pelo lado
 * dela. Só opacidade e `transform` se movem; a altura do painel acompanha de
 * imediato, porque animá-la exigiria recorte e recorte comeria o anel de foco
 * dos campos (ver AuthCard.module.css).
 */
/** `#entrar` abre o cartão no login; qualquer outro hash abre no cadastro. */
function modoDoHash(): Modo {
  return window.location.hash === '#entrar' ? 'entrar' : 'criar';
}

export function AuthCard() {
  /* O hash é lido de forma síncrona no primeiro render: começar em "criar" e
     corrigir depois faria o cartão piscar de um formulário para o outro. */
  const [modo, setModo] = useState<Modo>(modoDoHash);
  const idAbas = useId();

  /* Os botões "Entrar" do cabeçalho e do rodapé são âncoras para `#entrar`.
     Clicar neles com a seção já visível não remonta nada, então a troca de aba
     precisa vir do evento de hash. */
  useEffect(() => {
    const aoMudarHash = () => setModo(modoDoHash());
    window.addEventListener('hashchange', aoMudarHash);
    return () => window.removeEventListener('hashchange', aoMudarHash);
  }, []);

  const criando = modo === 'criar';

  return (
    <div className={styles.card}>
      <div className={styles.abas} role="tablist" aria-label="Entrar ou criar conta">
        {/* Fundo da aba ativa. Fica fora do laço de propósito: é UMA pastilha que
            desliza de um lado ao outro, e não duas que acendem e apagam. */}
        <span
          aria-hidden="true"
          className={[styles.pastilha, !criando && styles.pastilhaEntrar].filter(Boolean).join(' ')}
        />

        {(['criar', 'entrar'] as const).map((valor) => (
          <button
            key={valor}
            type="button"
            role="tab"
            id={`${idAbas}-${valor}`}
            aria-selected={modo === valor}
            aria-controls={`${idAbas}-painel`}
            className={[styles.aba, modo === valor && styles.abaAtiva].filter(Boolean).join(' ')}
            onClick={() => setModo(valor)}
          >
            {valor === 'criar' ? 'Criar conta' : 'Entrar'}
          </button>
        ))}
      </div>

      <div
        id={`${idAbas}-painel`}
        role="tabpanel"
        aria-labelledby={`${idAbas}-${modo}`}
        className={styles.painel}
      >
        {/* A `key` é o que reinicia a animação de entrada a cada troca de aba:
            sem ela o navegador reaproveitaria o elemento e o formulário novo
            apareceria seco no lugar do anterior. */}
        <div
          key={modo}
          className={[styles.conteudo, criando ? styles.conteudoCriar : styles.conteudoEntrar].join(
            ' ',
          )}
        >
          {criando ? (
            /* O par do rodapé do login: os dois formulários oferecem o caminho
               para o outro no mesmo lugar, abaixo do botão de envio. Sem isso,
               quem já tem conta e caiu no cadastro só tinha a aba lá em cima,
               longe de onde o olho está quando termina de ler o formulário. */
            <CadastroForm
              seletor="linha"
              rodape={
                <p className={styles.rodape}>
                  Já tem uma conta?{' '}
                  <button type="button" className={styles.link} onClick={() => setModo('entrar')}>
                    entrar
                  </button>
                </p>
              }
            />
          ) : (
            <LoginForm
              rodape={
                <p className={styles.rodape}>
                  Ainda não tem conta?{' '}
                  <button type="button" className={styles.link} onClick={() => setModo('criar')}>
                    criar agora
                  </button>
                </p>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
