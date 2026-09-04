import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import {
  AlertIcon,
  BadgeIcon,
  CouncilIcon,
  PencilIcon,
} from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import styles from './SecaoConselhos.module.css';

type SecaoConselhosProps = {
  admin: AdminConselhos;
};

/** Como o conselho é escrito por extenso. Uma função só, para as três telas que
    o mostram não inventarem três formatos. */
function rotulo(nome: string, numero: string) {
  return `${nome}-${numero}`;
}

/**
 * A área de conselhos: estatística em cima, manutenção embaixo.
 *
 * ---- Por que a estatística vem primeiro ----
 *
 * Quem abre uma tela de administração chega para responder "como está", e só
 * depois para mexer. Pôr a tabela primeiro obrigaria a rolar para ver o resumo
 * que deveria ter aberto a leitura — e o gráfico aqui não é enfeite: ele é o
 * único lugar do sistema que mostra a distribuição dos profissionais pelos
 * conselhos, que é o que diz se um conselho novo faz falta.
 *
 * ---- A exclusão confirma na própria linha ----
 *
 * Excluir é irreversível e merece um segundo ato, mas um diálogo modal para uma
 * linha de tabela tira a pessoa do contexto em que ela estava decidindo: ela
 * olhava para a contagem daquele conselho, e o modal cobre justamente isso. A
 * linha vira a confirmação, com o nome do conselho na frase.
 *
 * ---- O botão de excluir só existe onde a exclusão pode acontecer ----
 *
 * Conselho com fisioterapeutas vinculados não pode ser removido, e o servidor
 * recusa. A tela não oferece o botão nesses casos, e diz por quê. Oferecer e
 * depois negar é ensinar a pessoa a desconfiar dos próprios botões.
 */
export function SecaoConselhos({ admin }: SecaoConselhosProps) {
  const { conselhos, carregando, erroCarga, aberto, editando, campos, enviando } = admin;

  return (
    <section id="conselhos" className={styles.secao} aria-labelledby="conselhos-titulo">
      <header className={styles.cabecalho}>
        <span className={styles.icone} aria-hidden="true">
          <CouncilIcon size={20} />
        </span>

        <div className={styles.titulos}>
          <h2 id="conselhos-titulo" className={styles.titulo}>
            Conselhos
          </h2>
          <p className={styles.subtitulo}>
            A lista que o fisioterapeuta escolhe no cadastro. Mexer aqui muda o que ele vê.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" inline onClick={admin.abrirCriacao}>
          Novo conselho
        </Button>
      </header>

      {erroCarga && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {erroCarga}
        </Callout>
      )}

      {aberto && (
        <form className={styles.formulario} onSubmit={(e) => void admin.handleSubmit(e)}>
          <h3 className={styles.formularioTitulo}>
            {editando ? 'Editar conselho' : 'Novo conselho'}
          </h3>

          <div className={styles.grade}>
            <TextField
              label="Sigla"
              name="nome"
              icon={<BadgeIcon />}
              placeholder="Ex.: CREFITO"
              hint="· sem a região"
              required
              maxLength={40}
              value={campos.nome}
              onChange={(e) => admin.setCampos({ ...campos, nome: e.target.value })}
            />

            <TextField
              label="Região"
              name="numero"
              placeholder="Ex.: 3"
              required
              maxLength={10}
              value={campos.numero}
              onChange={(e) => admin.setCampos({ ...campos, numero: e.target.value })}
            />

            <TextField
              label="UF"
              name="uf"
              placeholder="SP"
              required
              maxLength={2}
              /* `pattern` e não `type`: o navegador valida antes do envio e a
                 mensagem sai no idioma do usuário, de graça. O `toUpperCase` no
                 `onChange` evita que a validação recuse "sp" digitado correto. */
              pattern="[A-Za-z]{2}"
              value={campos.uf}
              onChange={(e) => admin.setCampos({ ...campos, uf: e.target.value.toUpperCase() })}
            />
          </div>

          {admin.erro && (
            <Callout tom="erro" role="alert" className={styles.recado}>
              {admin.erro}
            </Callout>
          )}

          <div className={styles.acoesFormulario}>
            <Button type="submit" variant="primary" compact inline disabled={enviando}>
              {enviando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar conselho'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              compact
              inline
              onClick={admin.fechar}
              disabled={enviando}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <div className={styles.painel}>
        <div className={styles.estatistica}>
          <h3 className={styles.blocoTitulo}>Fisioterapeutas por conselho</h3>

          <div className={styles.numeros}>
            <p className={styles.numero}>
              <strong>{admin.total}</strong>
              <span>{admin.total === 1 ? 'conselho' : 'conselhos'}</span>
            </p>
            <p className={styles.numero}>
              <strong>{admin.totalFisioterapeutas}</strong>
              <span>
                {admin.totalFisioterapeutas === 1 ? 'fisioterapeuta' : 'fisioterapeutas'}
              </span>
            </p>
          </div>

          {carregando ? (
            <p className={styles.carregando}>Carregando…</p>
          ) : (
            <BarChart
              unidade="fisioterapeutas"
              vazio="Nenhum conselho cadastrado ainda."
              dados={conselhos.map((c) => ({
                id: c.id,
                rotulo: rotulo(c.nome, c.numero),
                detalhe: c.uf,
                valor: c.fisioterapeutas,
              }))}
            />
          )}
        </div>

        <div className={styles.tabelaBloco}>
          <h3 className={styles.blocoTitulo}>Todos os conselhos</h3>

          {admin.erroExclusao && (
            <Callout tom="erro" role="alert" className={styles.recado}>
              {admin.erroExclusao}
            </Callout>
          )}

          {!carregando && conselhos.length === 0 ? (
            <p className={styles.carregando}>
              Nenhum conselho cadastrado. Crie o primeiro para o cadastro de fisioterapeuta
              funcionar.
            </p>
          ) : (
            /* O contêiner rola por dentro: numa tela estreita a tabela prefere
               deslizar a espremer a coluna de ações até o alvo de toque sumir. */
            <div className={styles.rolagem}>
              <table className={styles.tabela}>
                <thead>
                  <tr>
                    <th scope="col">Conselho</th>
                    <th scope="col">UF</th>
                    <th scope="col" className={styles.numerico}>
                      Vinculados
                    </th>
                    <th scope="col">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {conselhos.map((conselho) => {
                    const nome = rotulo(conselho.nome, conselho.numero);
                    const confirmando = admin.confirmando === conselho.id;

                    return (
                      <tr key={conselho.id}>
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
                                disabled={enviando}
                              >
                                Confirmar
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
                                {/* O nome do conselho entra no rótulo acessível:
                                    numa tabela, "Editar" repetido dez vezes não
                                    diz a quem. */}
                                Editar<span className="sr-only"> {nome}</span>
                              </Button>

                              {/* O botão de excluir só existe onde a exclusão
                                  pode acontecer. Não há rótulo de "em uso" na
                                  linha: repetido em quase toda linha ele vira
                                  ruído, e a coluna "Vinculados" ao lado já diz o
                                  motivo. UMA nota embaixo da tabela explica a
                                  regra, como na zona de risco do perfil. */}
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
                  })}
                </tbody>
              </table>
            </div>
          )}

          {conselhos.some((c) => c.fisioterapeutas > 0) && (
            <p className={styles.nota}>
              Conselho com profissionais vinculados não pode ser excluído.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
