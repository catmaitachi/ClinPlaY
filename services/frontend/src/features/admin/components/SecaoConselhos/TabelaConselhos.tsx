import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { CloseIcon, MapPinIcon, SearchIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import { LinhaConselho } from './LinhaConselho';
import { FORM_EDICAO } from './rotulo';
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
  const { conselhos, filtrados, carregando } = admin;

  return (
    <div className={styles.tabelaBloco}>
      <div className={styles.filtros}>
        <h3 className={styles.blocoTitulo}>Todos os conselhos</h3>

        {/* Ferramentas à esquerda, ação à direita, na mesma linha. O "Novo
            conselho" já esteve no cabeçalho da seção, ao lado do título; desceu
            para cá porque é uma ação sobre a LISTA, como a busca e o filtro, e
            não sobre a seção inteira — que também contém o gráfico, onde ele não
            tem o que fazer. */}
        <div className={styles.barraFiltro}>
          {/* Busca e filtro só existem quando há o que filtrar: duas ferramentas
              acima de uma lista de dois itens são mais trabalho que a lista. */}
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

            {/* "Todas as UFs" é OPÇÃO, não `placeholder`. O placeholder do
                `SelectField` é `disabled` de propósito: ele é o pedido de escolha
                de um campo obrigatório, e não um valor. Num filtro, "todas" é uma
                escolha legítima — como placeholder ela ficava visível e
                inselecionável, e quem filtrasse uma UF não tinha como voltar. */}
            <SelectField
              label="UF"
              name="filtroUf"
              icon={<MapPinIcon />}
              value={admin.uf}
              onChange={(e) => admin.setUf(e.target.value)}
              options={[
                { value: '', label: 'Todas' },
                ...admin.ufs.map((u) => ({ value: u, label: u })),
              ]}
            />

            {/* A saída do filtro fica JUNTO dos campos, e não só na mensagem de
                lista vazia: filtrar até sobrar uma linha é tão comum quanto
                filtrar até não sobrar nenhuma, e no primeiro caso não havia
                nenhum caminho de volta na tela. */}
            {admin.filtrando && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  inline
                  className={styles.limparFiltro}
                  onClick={admin.limparFiltros}
                >
                  <CloseIcon size={15} aria-hidden="true" />
                  Limpar
                </Button>
              )}
            </div>
          )}

          <Button type="button" variant="primary" size="sm" inline onClick={admin.abrirCriacao}>
            Novo conselho
          </Button>
        </div>
      </div>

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
          <button type="button" className={styles.limpar} onClick={admin.limparFiltros}>
            Limpar filtros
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
              {filtrados.map((conselho) => (
                <LinhaConselho key={conselho.id} conselho={conselho} admin={admin} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* O formulário da linha em edição. Ele é VAZIO e fica aqui fora porque o
          parser do HTML expulsa um `<form>` que seja filho de `<tr>` ou `<tbody>`;
          os campos da linha se filiam a ele pelo atributo `form`, e é assim que a
          validação nativa continua valendo dentro da tabela. */}
      <form id={FORM_EDICAO} onSubmit={(e) => void admin.handleSubmit(e)} />

      {admin.editando && admin.erro && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {admin.erro}
        </Callout>
      )}

      {/* A única prosa da tabela, e ela diz o que nenhuma linha diz de si mesma:
          por que algumas não têm botão de excluir. */}
      {filtrados.some((c) => c.fisioterapeutas > 0) && (
        <p className={styles.nota}>Conselho com profissionais vinculados não pode ser excluído.</p>
      )}
    </div>
  );
}
