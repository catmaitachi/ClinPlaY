import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { CloseIcon, SearchIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import { FormularioConselho } from './FormularioConselho';
import { LinhaConselho } from './LinhaConselho';
import { rotuloConselho } from './rotulo';
import styles from './SecaoConselhos.module.css';

type TabelaConselhosProps = {
  admin: AdminConselhos;
};

/**
 * A lista completa: busca, filtro e a tabela.
 *
 * ---- Três estados de "não há tabela", e eles são diferentes ----
 *
 * Carregando, nada CADASTRADO e nada ENCONTRADO. Os dois últimos confundidos
 * fazem a pessoa achar que apagou tudo, e o de busca vazia leva junto a saída:
 * sem ela, quem não percebeu o filtro ligado não tem como desligá-lo.
 */
export function TabelaConselhos({ admin }: TabelaConselhosProps) {
  const { conselhos, filtrados, daPagina, carregando } = admin;
  const editado = admin.editando ? conselhos.find((c) => c.id === admin.editando) : undefined;

  return (
    <div className={styles.tabelaBloco}>
      <div className={styles.filtros}>
        <h3 className={styles.blocoTitulo}>Todos os conselhos</h3>

        {/* Busca à esquerda, ação à direita, na MESMA linha inclusive no mobile: a
            busca encolhe e o botão mantém a largura, que é a ordem de prioridade
            certa entre um campo que aceita qualquer largura e um rótulo que não.

            O "Novo conselho" já esteve no cabeçalho da seção, ao lado do título;
            desceu para cá porque é ação sobre a LISTA, como a busca, e não sobre
            a seção inteira, que também contém o gráfico. */}
        <div className={styles.barraFiltro}>
          {/* A busca só existe quando há o que buscar: uma ferramenta acima de uma
              lista de dois itens é mais trabalho que a lista.

              Havia um seletor de UF ao lado, e ele SAIU: a busca já casa com a UF,
              e um seletor que só faz o que o campo do lado já fazia é uma segunda
              maneira de chegar ao mesmo lugar, ocupando a linha que no mobile o
              botão de criar precisa dividir. */}
          {conselhos.length > 1 && (
            <div className={styles.camposFiltro}>
              <TextField
                label="Buscar"
                name="busca"
                type="search"
                icon={<SearchIcon />}
                placeholder="Sigla, região ou UF"
                value={admin.busca}
                onChange={(e) => admin.setBusca(e.target.value)}
              />

              {/* A saída da busca fica JUNTO do campo, e não só na mensagem de
                  lista vazia: buscar até sobrar uma linha é tão comum quanto
                  buscar até não sobrar nenhuma, e no primeiro caso não havia
                  nenhum caminho de volta na tela. */}
              {admin.buscando && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  inline
                  className={styles.limparFiltro}
                  onClick={admin.limparBusca}
                >
                  <CloseIcon size={15} aria-hidden="true" />
                  Limpar
                </Button>
              )}
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="sm"
            inline
            className={styles.botaoCriar}
            onClick={admin.abrirCriacao}
          >
            Novo conselho
          </Button>
        </div>
      </div>

      {/* Criar e editar abrem em janela (pedido do Lucas, 19/10/2026: o que abre
          formulário é pop-up). A janela desce do topo, perto de onde a pessoa
          clicou, e um formulário só serve aos dois modos. */}
      <Dialogo aberto={admin.aberto} titulo={editado ? `Editar ${rotuloConselho(editado.nome, editado.numero)}` : 'Novo conselho'} aoFechar={admin.fechar}>
        <FormularioConselho admin={admin} />
      </Dialogo>

      {admin.erroExclusao && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {admin.erroExclusao}
        </Callout>
      )}

      {carregando && <p className={styles.carregando}>Carregando…</p>}

      {!carregando && conselhos.length === 0 && (
        <p className={styles.carregando}>
          Nenhum conselho cadastrado. Crie o primeiro para o cadastro de fisioterapeuta
          funcionar.
        </p>
      )}

      {!carregando && conselhos.length > 0 && filtrados.length === 0 && (
        <p className={styles.carregando}>
          Nenhum conselho corresponde à busca.{' '}
          <button type="button" className={styles.limpar} onClick={admin.limparBusca}>
            Limpar busca
          </button>
        </p>
      )}

      {filtrados.length > 0 && (
        /* O contêiner rola por dentro: numa tela estreita a tabela prefere
           deslizar a espremer a coluna de ações até o alvo de toque sumir. */
        <div className={styles.rolagem}>
          <table className={styles.tabela}>
            <thead>
              <tr>
                <th scope="col">Conselho</th>
                <th scope="col" className={styles.centrado}>
                  UF
                </th>
                <th scope="col" className={`${styles.centrado} ${styles.numerico}`}>
                  Vinculados
                </th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {daPagina.map((conselho) => (
                <LinhaConselho
                  key={conselho.id}
                  conselho={conselho}
                  admin={admin}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Paginacao
        pagina={admin.pagina}
        totalPaginas={admin.totalPaginas}
        total={filtrados.length}
        porPagina={admin.porPagina}
        unidade="conselhos"
        onMudar={admin.setPagina}
      />

      {/* A única prosa da tabela, e ela diz o que nenhuma linha diz de si mesma:
          por que algumas não têm botão de excluir. A regra vale para a lista
          inteira, então ela olha os filtrados e não só a página aberta: some numa
          página e reaparece na outra seria a mesma nota piscando. */}
      {filtrados.some((c) => c.fisioterapeutas > 0) && (
        <p className={styles.nota}>Conselho com profissionais vinculados não pode ser excluído.</p>
      )}
    </div>
  );
}
