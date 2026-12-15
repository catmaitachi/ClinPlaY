import { useEffect, useId, useRef } from 'react';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { linkDoGoogleAgenda } from '../../googleAgenda';
import { duracaoTexto } from '../../horarios';
import { diaPorExtenso } from '../../quando';
import type { MinhaConsulta } from '../../types';
import styles from './ConsultaMarcada.module.css';

type Props = {
  consulta: MinhaConsulta;
  /** Volta ao começo da tela, para marcar outra (outro tratamento, outro dia). */
  aoMarcarOutra: () => void;
};

/**
 * O fim da marcação (RF30): a consulta que acabou de nascer, dita por inteiro, no lugar
 * do formulário que a criou. O formulário SAI, e não fica embaixo com um aviso verde em
 * cima: a escolha já foi feita, e campos ainda abertos convidam a marcar de novo sem
 * querer.
 *
 * O foco vai para o título ao montar. Sem isso, o botão que a pessoa apertou some com o
 * formulário e o foco do teclado e do leitor de tela cai no começo da página, longe da
 * notícia.
 *
 * **"Adicionar ao Google Agenda" é a tecla** (RF34): ele aparece aqui, depois de o
 * paciente conferir o horário e marcar, e é a próxima coisa que se faz com uma consulta
 * recém-marcada. É link, e não botão (abre o modelo de evento do Google numa aba nova, sem
 * nada do nosso lado), e diz isso ao leitor de tela. Os outros dois destinos são `link`:
 * a tecla anda sozinha.
 */
export function ConsultaMarcada({ consulta: c, aoMarcarOutra }: Props) {
  const idTitulo = useId();
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  return (
    <section className={styles.marcada} aria-labelledby={idTitulo}>
      <span className={styles.selo} aria-hidden="true">
        <Simbolo nome="event_available" tamanho={2} />
      </span>
      <h2 id={idTitulo} ref={titulo} tabIndex={-1} className={styles.titulo}>
        Consulta marcada
      </h2>
      <p className={styles.quando}>
        {diaPorExtenso(c.quando)}, às {c.quando.slice(11, 16)}
      </p>

      <ul className={styles.detalhes}>
        <li>
          <Simbolo nome="schedule" tamanho={1.15} />
          {duracaoTexto(c.duracaoMin)}
        </li>
        <li>
          <Simbolo nome="domain" tamanho={1.15} />
          {c.clinica.nome}, com {c.profissional}
        </li>
        {c.tratamento && (
          <li>
            <Simbolo nome="clinical_notes" tamanho={1.15} />
            {c.tratamento.titulo}
          </li>
        )}
      </ul>

      <p className={styles.nota}>A presença se confirma nas 24 horas antes, em Suas consultas.</p>

      <div className={styles.acoes}>
        <ButtonLink
          href={linkDoGoogleAgenda(c, window.location.origin)}
          target="_blank"
          rel="noopener noreferrer"
          variant="primary"
          inline
        >
          <Simbolo nome="calendar_month" tamanho={1.25} />
          Adicionar ao Google Agenda
          <span className="sr-only"> (abre em outra aba)</span>
        </ButtonLink>
        <ButtonLink to="/consultas" variant="link" inline>
          Ver minhas consultas
        </ButtonLink>
        <Button variant="link" inline onClick={aoMarcarOutra}>
          Marcar outra
        </Button>
      </div>

      {/* Dizer o que vai, e o que não vai, é o que deixa a pessoa decidir: a agenda do
          Google costuma ser compartilhada, e o tratamento é dado de saúde. */}
      <p className={styles.privacidade}>No Google Agenda, o evento leva a clínica, quem atende e a hora. O nome do tratamento fica só aqui.</p>
    </section>
  );
}
