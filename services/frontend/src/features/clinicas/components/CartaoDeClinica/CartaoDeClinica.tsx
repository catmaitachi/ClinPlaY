import { Link } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { rotuloDoCargo } from '../../cargo';
import type { MinhaClinica } from '../../types';
import styles from './CartaoDeClinica.module.css';

/**
 * Uma clínica no início do profissional: o nome, o cargo dele ali e o que pede
 * atenção. O cartão inteiro leva à clínica.
 */
export function CartaoDeClinica({ clinica }: { clinica: MinhaClinica }) {
  const { feedbacksNaoVistos, solicitacoesPendentes, consultasPorMarcar } = clinica.atencao;
  const itens: Array<{ icone: NomeSimbolo; texto: string }> = [];
  if (feedbacksNaoVistos) itens.push({ icone: 'mark_chat_unread', texto: feedbacksNaoVistos === 1 ? '1 feedback novo' : `${feedbacksNaoVistos} feedbacks novos` });
  if (solicitacoesPendentes) itens.push({ icone: 'how_to_reg', texto: solicitacoesPendentes === 1 ? '1 solicitação' : `${solicitacoesPendentes} solicitações` });
  if (consultasPorMarcar) itens.push({ icone: 'event_busy', texto: consultasPorMarcar === 1 ? '1 consulta por marcar' : `${consultasPorMarcar} consultas por marcar` });

  return (
    <Link to={`/clinicas/${clinica.id}`} className={styles.cartao}>
      <span className={styles.cabeca}>
        <span className={styles.nome}>{clinica.nome}</span>
        <span className={styles.cargo} data-responsavel={clinica.cargo.responsavel || undefined}>
          <Simbolo nome={clinica.cargo.responsavel ? 'workspace_premium' : clinica.cargo.permissoes.length ? 'key' : 'person'} tamanho={1} />
          {rotuloDoCargo(clinica.cargo)}
        </span>
      </span>
      <span className={styles.local}>
        <span>{clinica.especialidade}</span>
        {/* O ponto anda com o texto seguinte: nunca sobra sozinho no fim da linha. */}
        <span className={styles.par}>
          <span aria-hidden="true" className={styles.ponto} />
          {clinica.cidade}, {clinica.uf}
        </span>
      </span>
      {itens.length > 0 ? (
        <span className={styles.atencao}>
          {itens.map((i) => (
            <span key={i.texto} className={styles.item}>
              <Simbolo nome={i.icone} tamanho={1.05} />
              {i.texto}
            </span>
          ))}
        </span>
      ) : (
        <span className={styles.tranquilo}>Nada pedindo atenção.</span>
      )}
      <Simbolo nome="chevron_right" className={styles.seta} />
    </Link>
  );
}
