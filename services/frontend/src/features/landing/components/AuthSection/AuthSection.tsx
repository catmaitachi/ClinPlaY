import { Suspense, lazy } from 'react';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { CheckCircleIcon } from '../../../../components/ui/icons';
import { useRevelarAoEntrar } from '../../../../hooks/useRevelarAoEntrar';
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
  'Paciente, fisioterapeuta ou clínica no mesmo formulário',
  'Seus dados de saúde ficam visíveis só para quem trata você',
];

/**
 * Segunda seção da landing: criar conta ou entrar sem sair da página.
 *
 * Duas colunas no desktop, com o texto à esquerda e o cartão à direita. O
 * formulário tem a largura de um formulário, não a da seção: esticá-lo até a
 * borda deixava os campos enormes e o cartão vazio no meio. O espaço que sobra
 * ao lado é do título, que é o que convence quem ainda não decidiu.
 */
export function AuthSection() {
  const { ref, visivel } = useRevelarAoEntrar<HTMLDivElement>();

  return (
    <section id="comecar" className={styles.secao} aria-labelledby="comecar-titulo">
      {/* Segunda âncora para o mesmo destino: `#comecar` abre o cartão no
          cadastro e `#entrar` no login (ver AuthCard). */}
      <span id="entrar" className={styles.ancora} aria-hidden="true" />
      <div ref={ref} className={styles.conteudo} data-revelar={visivel}>
        <div className={styles.texto}>
          <Tag dot>Leva um minuto</Tag>

          <h2 id="comecar-titulo" className={styles.titulo}>
            Crie sua conta e comece hoje
          </h2>

          <p className={styles.subtitulo}>
            Paciente ou fisioterapeuta, o cadastro é o mesmo. Já usa a ClinPlaY? Entre
            pela aba ao lado.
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

        <div className={styles.cartao}>
          <Suspense fallback={<div className={styles.esqueleto} aria-hidden="true" />}>
            <AuthCard />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
