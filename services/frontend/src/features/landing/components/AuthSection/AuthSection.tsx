import { Suspense, lazy } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { hifenizar } from '../../../../lib/hifenizacao';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './AuthSection.module.css';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';

/**
 * O cartão vem por `lazy` porque ele arrasta o SDK do Supabase (54 kB gzip).
 * Ninguém o vê no primeiro quadro: ele chega enquanto o visitante ainda lê o
 * hero, e o esqueleto segura o espaço para o layout não
 * saltar quando chegar.
 */
const AuthCard = lazy(() => import('../AuthCard').then((m) => ({ default: m.AuthCard })));

/* Nada aqui promete preço ou plano: o modelo comercial ainda não existe, e
   "sem cartão de crédito" seria uma promessa que ninguém no time fez. */
const VANTAGENS: Array<{ icone: NomeSimbolo; texto: string }> = [
  { icone: 'clinical_notes', texto: 'Prescreva os seus exercícios' },
  { icone: 'lock', texto: 'Dado de saúde só para a equipe' },
];

/**
 * Criar conta ou entrar sem sair da página. O cadastro daqui é só do
 * FISIOTERAPEUTA (17/10/2026): a landing fala com a clínica, e o paciente
 * chega por um link que o profissional envia (`/paciente`). Quem é paciente e
 * caiu aqui encontra esse caminho no texto, sem a ficha de perfil no cartão.
 *
 * COLUNA ÚNICA centralizada, título em cima e cartão embaixo. Ver o cabeçalho do
 * CSS para as duas razões: o hero logo acima já é texto à esquerda com peça à
 * direita, e o cadastro completo não cabe em meia largura sem desmontar em torre.
 */
export function AuthSection() {

  return (
    <section className={styles.secao} aria-labelledby="comecar-titulo" data-cena data-flutua>
      <div className={styles.conteudo}>
        <div className={styles.texto} data-entra="subir">
          <h2 id="comecar-titulo" className={styles.titulo}>
            <TextoFlutuante partes={['Crie sua conta de fisioterapeuta']} />
          </h2>

          <p className={styles.subtitulo}>
            {hifenizar(
              'Depois, envie o link de cadastro aos seus pacientes. Já tem conta?',
            )}{' '}
            <a href="#entrar">Entre por aqui</a>. É paciente?{' '}
            <Link to="/paciente">Crie a sua aqui</Link>.
          </p>

          <ul className={styles.vantagens}>
            {VANTAGENS.map((item) => (
              <li key={item.texto} className={styles.vantagem}>
                <Simbolo nome={item.icone} />
                {item.texto}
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
        <div className={styles.cartao} data-entra="subir" style={{ '--ordem': 1 } as CSSProperties}>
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
