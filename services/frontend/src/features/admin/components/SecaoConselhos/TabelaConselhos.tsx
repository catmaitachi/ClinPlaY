import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { MapPinIcon, SearchIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import { LinhaConselho } from './LinhaConselho';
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

        {/* Busca e filtro só existem quando há o que filtrar: dois campos acima de
            uma lista de dois itens são mais trabalho que a própria lista. */}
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

            <SelectField
              label="UF"
              name="filtroUf"
              icon={<MapPinIcon />}
              placeholder="Todas"
              value={admin.uf}
              onChange={(e) => admin.setUf(e.target.value)}
              options={admin.ufs.map((u) => ({ value: u, label: u }))}
            />
          </div>
        )}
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

      {/* A única prosa da tabela, e ela diz o que nenhuma linha diz de si mesma:
          por que algumas não têm botão de excluir. */}
      {filtrados.some((c) => c.fisioterapeutas > 0) && (
        <p className={styles.nota}>Conselho com profissionais vinculados não pode ser excluído.</p>
      )}
    </div>
  );
}
