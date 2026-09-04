import { Button } from '../../../../components/ui/Button/Button';
import { AlertIcon, PencilIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import type { ConselhoAdmin } from '../../types';
import { rotuloConselho } from './rotulo';
import styles from './SecaoConselhos.module.css';

type LinhaConselhoProps = {
  conselho: ConselhoAdmin;
  admin: AdminConselhos;
};

/**
 * Uma linha da tabela.
 *
 * Ela é componente próprio porque concentra TODA a ramificação por linha: o modo
 * normal contra o de confirmação, e a existência ou não do botão de excluir. Com
 * isso na tabela, a tabela deixava de ser uma tabela e virava três `if` aninhados
 * dentro de um `map`.
 *
 * ---- A confirmação acontece na própria linha ----
 *
 * Excluir é irreversível e merece um segundo ato, mas um diálogo modal para uma
 * linha de tabela tira a pessoa do contexto em que ela estava decidindo: ela
 * olhava para a contagem daquele conselho, e o modal cobre justamente isso. A
 * linha vira a pergunta, com o nome do conselho dentro dela.
 *
 * ---- O botão de excluir só existe onde a exclusão pode acontecer ----
 *
 * Conselho com fisioterapeutas vinculados não pode ser removido, e o servidor
 * recusa. Oferecer o botão e depois negar ensina a pessoa a desconfiar dos
 * próprios botões. Não há etiqueta de "em uso" na linha: repetida em quase toda
 * linha ela vira ruído, a coluna "Vinculados" ao lado já diz o motivo, e uma nota
 * embaixo da tabela explica a regra uma vez.
 */
export function LinhaConselho({ conselho, admin }: LinhaConselhoProps) {
  const nome = rotuloConselho(conselho.nome, conselho.numero);
  const confirmando = admin.confirmando === conselho.id;

  return (
    <tr>
      <th scope="row" className={styles.celulaNome}>
        {nome}
      </th>
      <td>{conselho.uf}</td>
      <td className={styles.numerico}>{conselho.fisioterapeutas}</td>
      <td>
        {confirmando ? (
          <div className={styles.acoesLinha}>
            <span className={styles.pergunta}>Excluir {nome}?</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              inline
              className={styles.perigo}
              onClick={() => void admin.confirmarExclusao(conselho.id)}
              disabled={admin.enviando}
            >
              Confirmar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              inline
              onClick={() => admin.setConfirmando(null)}
              disabled={admin.enviando}
            >
              Cancelar
            </Button>
          </div>
        ) : (
          <div className={styles.acoesLinha}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              inline
              onClick={() => admin.abrirEdicao(conselho)}
            >
              <PencilIcon size={15} aria-hidden="true" />
              {/* O nome entra no rótulo acessível: numa tabela, "Editar" repetido
                  dez vezes não diz a quem. */}
              Editar<span className="sr-only"> {nome}</span>
            </Button>

            {conselho.fisioterapeutas === 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                inline
                className={styles.perigoFantasma}
                onClick={() => {
                  admin.setConfirmando(conselho.id);
                  admin.fechar();
                }}
              >
                <AlertIcon size={15} aria-hidden="true" />
                Excluir<span className="sr-only"> {nome}</span>
              </Button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
