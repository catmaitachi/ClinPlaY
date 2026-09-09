import { Button } from '../../../../components/ui/Button/Button';
import { AlertIcon, PencilIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import type { ConselhoAdmin } from '../../types';
import { FORM_EDICAO, rotuloConselho } from './rotulo';
import styles from './SecaoConselhos.module.css';

type LinhaConselhoProps = {
  conselho: ConselhoAdmin;
  admin: AdminConselhos;
};

/**
 * Uma linha da tabela, nos seus três modos: leitura, EDIÇÃO e confirmação de
 * exclusão.
 *
 * Ela é componente próprio porque concentra toda essa ramificação. Com os três
 * modos dentro da tabela, a tabela deixava de ser uma tabela e virava três `if`
 * aninhados dentro de um `map`.
 *
 * ---- A edição acontece NA LINHA ----
 *
 * Ela já foi num painel acima da lista, e o painel ficou só para a criação. O
 * motivo é o mesmo da confirmação de exclusão: a pessoa decide corrigir olhando
 * para a linha, e mandar a edição para outro lugar da tela a obriga a confirmar
 * de memória qual das dez linhas ela estava vendo. Editar onde o dado está é a
 * mesma regra que já vale no perfil, onde o nome vira campo no lugar do nome.
 *
 * ---- Os campos pertencem a um `<form>` que não é ancestral deles ----
 *
 * `<form>` não pode ser filho de `<tr>` nem de `<tbody>`: o parser do HTML o
 * expulsa da tabela e o formulário chega ao DOM vazio, sem os campos. A saída é
 * do próprio HTML: o `<form>` mora fora da tabela e cada campo se filia a ele
 * pelo atributo `form`. Com isso a validação nativa continua valendo — `required`,
 * `pattern` e a mensagem no idioma do usuário, tudo de graça — que é o que se
 * perderia trocando o envio por um `onClick`.
 *
 * ---- Sem rótulo visível, e é a exceção certa ----
 *
 * Os campos levam `aria-label` porque quem os rotula visualmente é o CABEÇALHO DA
 * COLUNA, e repetir "Sigla" dentro de toda linha de uma coluna chamada "Conselho"
 * seria ruído em vinte linhas. A associação entre `<th scope="col">` e a célula
 * não alcança o controle dentro dela, então o rótulo acessível precisa ser dito —
 * e ele nomeia o conselho junto, senão vinte campos se anunciam iguais.
 */
export function LinhaConselho({ conselho, admin }: LinhaConselhoProps) {
  const nome = rotuloConselho(conselho.nome, conselho.numero);
  const editando = admin.editando === conselho.id;
  const confirmando = admin.confirmando === conselho.id;
  const { campos, enviando } = admin;

  if (editando) {
    return (
      <tr className={styles.linhaEditando}>
        <th scope="row" className={styles.celulaNome}>
          <div className={styles.camposNome}>
            <input
              form={FORM_EDICAO}
              className={styles.campoLinha}
              name="nome"
              aria-label={`Sigla do conselho ${nome}`}
              placeholder="Sigla"
              required
              maxLength={40}
              value={campos.nome}
              onChange={(e) => admin.setCampos({ ...campos, nome: e.target.value })}
            />
            <input
              form={FORM_EDICAO}
              className={`${styles.campoLinha} ${styles.campoCurto}`}
              name="numero"
              aria-label={`Região do conselho ${nome}`}
              placeholder="Região"
              required
              maxLength={10}
              value={campos.numero}
              onChange={(e) => admin.setCampos({ ...campos, numero: e.target.value })}
            />
          </div>
        </th>
        <td className={styles.centrado}>
          <input
            form={FORM_EDICAO}
            className={`${styles.campoLinha} ${styles.campoCurto}`}
            name="uf"
            aria-label={`UF do conselho ${nome}`}
            placeholder="UF"
            required
            maxLength={2}
            pattern="[A-Za-z]{2}"
            value={campos.uf}
            onChange={(e) => admin.setCampos({ ...campos, uf: e.target.value.toUpperCase() })}
          />
        </td>
        <td className={`${styles.centrado} ${styles.numerico}`}>{conselho.fisioterapeutas}</td>
        <td>
          <div className={styles.acoesLinha}>
            <Button
              type="submit"
              form={FORM_EDICAO}
              variant="primary"
              size="sm"
              inline
              disabled={enviando}
            >
              {enviando ? 'Salvando…' : 'Salvar'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              inline
              onClick={admin.fechar}
              disabled={enviando}
            >
              Cancelar
            </Button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <th scope="row" className={styles.celulaNome}>
        {nome}
      </th>
      <td className={styles.centrado}>{conselho.uf}</td>
      <td className={`${styles.centrado} ${styles.numerico}`}>{conselho.fisioterapeutas}</td>
      <td>
        {confirmando ? (
          /* Excluir é irreversível e merece um segundo ato, mas um diálogo modal
             para uma linha de tabela cobre justamente a contagem que a pessoa
             estava olhando para decidir. A linha vira a confirmação.

             Sem frase: "Excluir CREFITO-3?" repetia o nome que já está na primeira
             célula da MESMA linha, e uma pergunta escrita ali obrigava a coluna de
             ações a crescer só naquela linha, desalinhando todas as outras. O par
             de botões, no lugar do par de sempre, já diz que a linha mudou de
             estado — e o vermelho do "Confirmar" diz o resto. */
          <div className={styles.acoesLinha}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              inline
              className={styles.perigo}
              onClick={() => void admin.confirmarExclusao(conselho.id)}
              disabled={enviando}
            >
              {/* O nome vai no rótulo acessível: sem a frase visível, quem ouve a
                  página precisa saber o que está confirmando. */}
              Confirmar<span className="sr-only"> exclusão de {nome}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              inline
              onClick={() => admin.setConfirmando(null)}
              disabled={enviando}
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

            {/* O botão de excluir só existe onde a exclusão pode acontecer:
                conselho com vínculos é recusado pelo servidor, e oferecer para
                depois negar ensina a desconfiar dos próprios botões. Não há
                etiqueta de "em uso" aqui — a coluna ao lado já diz o motivo, e
                uma nota embaixo da tabela explica a regra uma vez. */}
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
