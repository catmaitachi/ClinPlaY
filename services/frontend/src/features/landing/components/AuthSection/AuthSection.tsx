import { Suspense, lazy } from 'react';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { CheckCircleIcon } from '../../../../components/ui/icons';
import styles from './AuthSection.module.css';

/**
 * O cartão vem por `lazy` porque ele arrasta o SDK do Supabase (54 kB gzip).
 * Sendo a segunda seção, ninguém o vê no primeiro quadro: ele chega enquanto o
 * visitante ainda lê o hero, e o esqueleto segura o espaço para o layout não
 * saltar quando chegar.
 */
const AuthCard = lazy(() => import('../AuthCard').then((m) => ({ default: m.AuthCard })));

/* Nada aqui promete preço ou plano: o modelo comercial ainda não existe, e
   "sem cartão de crédito" seria uma promessa que ninguém no time fez. */
const VANTAGENS = [
  'Um cadastro só, para todas as clínicas em que você se tratar',
  'Seus dados de saúde ficam visíveis só para quem trata você',
];

/**
 * Segunda seção da landing: criar conta ou entrar sem sair da página.
 *
 * COLUNA ÚNICA centralizada, título em cima e cartão embaixo. Ver o cabeçalho do
 * CSS para as duas razões: o hero logo acima já é texto à esquerda com peça à
 * direita, e o cadastro completo não cabe em meia largura sem desmontar em torre.
 */
export function AuthSection() {

  return (
    <section className={styles.secao} aria-labelledby="comecar-titulo">
      <div className={styles.conteudo}>
        <div className={styles.texto}>
          <Tag dot>Leva um minuto</Tag>

          <h2 id="comecar-titulo" className={styles.titulo}>
            Crie sua conta e comece hoje
          </h2>

          <p className={styles.subtitulo}>
            Paciente ou fisioterapeuta, o cadastro é o mesmo. Já tem conta? Use a aba
            Entrar.
          </p>

          <ul className={styles.vantagens}>
            {VANTAGENS.map((item) => (
              <li key={item} className={styles.vantagem}>
                <CheckCircleIcon size={19} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* As duas âncoras ficam AQUI, coladas no cartão, e não na seção.
            Apontando para a seção, o clique em "Criar conta" parava no título e o
            formulário ficava abaixo da dobra: a pessoa chegava no lugar certo
            olhando para o lugar errado. `#comecar` abre o cartão no cadastro e
            `#entrar` no login (ver AuthCard) — o destino é o mesmo elemento, o
            que muda é qual aba o cartão lê do hash. Moram DENTRO do `.cartao`:
            como filhas da grade, cada uma ganhava o `gap` e o vão triplicava. */}
        <div className={styles.cartao}>
          <span id="comecar" className={styles.ancora} aria-hidden="true" />
          <span id="entrar" className={styles.ancora} aria-hidden="true" />
          <Suspense fallback={<div className={styles.esqueleto} aria-hidden="true" />}>
            <AuthCard />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
