import type { CSSProperties } from 'react';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { EsqueletoDeLista } from '../../../../components/ui/Esqueleto/Esqueleto';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { Bento, Celula, Reserva } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { FormularioConselho } from '../../components/SecaoConselhos/FormularioConselho';
import { rotuloConselho } from '../../components/SecaoConselhos/rotulo';
import { useConselhosAdmin } from '../../hooks/useConselhosAdmin';
import listas from '../listas.module.css';
import styles from './ConselhosPage.module.css';

/**
 * Os conselhos regionais que o fisioterapeuta escolhe no cadastro (mexer aqui muda o
 * que ele vê). Saiu da visão geral para uma página própria, como cada seção do painel
 * do profissional (21/10/2026). Em cima, numa célula, a distribuição dos profissionais
 * pelos conselhos, que é o que diz se um conselho novo faz falta; embaixo, a lista no
 * molde do painel. Editar abre em janela; excluir confirma na própria linha, e só
 * existe onde o servidor aceitaria (conselho sem profissionais).
 */
export function ConselhosPage() {
  const admin = useConselhosAdmin();
  const { conselhos, filtrados, daPagina, carregando } = admin;
  const editado = admin.editando ? conselhos.find((c) => c.id === admin.editando) : undefined;

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Conselhos" busca={{ rotulo: 'Buscar conselhos', placeholder: 'Sigla, nome ou UF', valor: admin.busca, aoMudar: admin.setBusca }}>
        <Pilula icone="add" aria-haspopup="dialog" onClick={admin.abrirCriacao}>
          Novo conselho
        </Pilula>
      </BarraDaAba>

      {admin.erroCarga && (
        <Callout tom="erro" role="alert">
          {admin.erroCarga}
        </Callout>
      )}

      {/* O gráfico mede TODOS os conselhos, e não os filtrados: a busca é recorte de trabalho da lista. */}
      <Bento>
        <Celula
          area="grafico"
          id="conselhos-grafico"
          icone="monitoring"
          titulo="Fisioterapeutas por conselho"
          nota={!carregando && `${admin.totalFisioterapeutas} em ${admin.total} ${admin.total === 1 ? 'conselho' : 'conselhos'}`}
        >
          {carregando ? (
            <Reserva altura="12rem" rotulo="Carregando o gráfico" />
          ) : (
            <BarChart
              unidade="fisioterapeutas"
              vazio="Nenhum conselho cadastrado ainda."
              dados={conselhos.map((c) => ({ id: c.id, rotulo: c.numero, detalhe: c.uf, descricao: rotuloConselho(c.nome, c.numero), valor: c.fisioterapeutas }))}
            />
          )}
        </Celula>
      </Bento>

      {/* Criar e editar abrem a mesma janela (pop-up, desde 19/10/2026). */}
      <Dialogo aberto={admin.aberto} titulo={editado ? `Editar ${rotuloConselho(editado.nome, editado.numero)}` : 'Novo conselho'} aoFechar={admin.fechar}>
        <FormularioConselho admin={admin} />
      </Dialogo>

      {admin.erroExclusao && (
        <Callout tom="erro" role="alert">
          {admin.erroExclusao}
        </Callout>
      )}

      {carregando && <EsqueletoDeLista rotulo="Carregando os conselhos" linhas={4} />}
      {!carregando && conselhos.length === 0 && <p className={secoes.vazio}>Nenhum conselho cadastrado. Crie o primeiro para o cadastro de fisioterapeuta funcionar.</p>}
      {!carregando && conselhos.length > 0 && filtrados.length === 0 && (
        <SemResultado termo={admin.busca} aoLimparBusca={admin.limparBusca} dica="A busca casa com a sigla, o nome e a UF do conselho." />
      )}

      {daPagina.length > 0 && (
        <>
          <ul className={secoes.tabela} style={{ '--modelo': '2.5rem minmax(0, 1.4fr) minmax(4rem, 0.4fr) minmax(7rem, 0.5fr) 15rem' } as CSSProperties}>
            <li className={secoes.cabecalho} aria-hidden="true">
              <span className={secoes.rotulo}>Conselho</span>
              <span className={secoes.rotulo}>UF</span>
              <span className={secoes.rotulo}>Fisioterapeutas</span>
              <span className={secoes.rotulo} data-direita>
                Ações
              </span>
            </li>
            {daPagina.map((c) => {
              const nome = rotuloConselho(c.nome, c.numero);
              const confirmando = admin.confirmando === c.id;
              return (
                <li key={c.id} className={secoes.registro}>
                  <span className={secoes.avatar} aria-hidden="true">
                    <Simbolo nome="verified" tamanho={1.1} />
                  </span>
                  <span className={secoes.principal}>
                    {nome}
                    <span className={`${secoes.secundario} ${secoes.soEstreita}`}>
                      {c.uf}, {c.fisioterapeutas === 1 ? '1 fisioterapeuta' : `${c.fisioterapeutas} fisioterapeutas`}
                    </span>
                  </span>
                  <span className={secoes.coluna}>{c.uf}</span>
                  <span className={secoes.coluna}>
                    <strong>{c.fisioterapeutas}</strong>
                  </span>
                  <span className={styles.acoes}>
                    {confirmando ? (
                      <>
                        <Button type="button" variant="link" inline onClick={() => admin.setConfirmando(null)} disabled={admin.enviando}>
                          Cancelar
                        </Button>
                        <Button type="button" variant="perigo" size="sm" inline onClick={() => void admin.confirmarExclusao(c.id)} disabled={admin.enviando}>
                          Excluir<span className="sr-only"> {nome}</span>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Pilula icone="edit" aria-haspopup="dialog" onClick={() => admin.abrirEdicao(c)}>
                          Editar<span className="sr-only"> {nome}</span>
                        </Pilula>
                        {/* Só onde a exclusão pode acontecer: conselho com profissionais é recusado pelo servidor. */}
                        {c.fisioterapeutas === 0 && (
                          <Pilula
                            icone="delete"
                            tom="perigo"
                            onClick={() => {
                              admin.setConfirmando(c.id);
                              admin.fechar();
                            }}
                          >
                            Excluir<span className="sr-only"> {nome}</span>
                          </Pilula>
                        )}
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <Paginacao pagina={admin.pagina} totalPaginas={admin.totalPaginas} total={filtrados.length} porPagina={admin.porPagina} unidade="conselhos" onMudar={admin.setPagina} />
          {filtrados.some((c) => c.fisioterapeutas > 0) && <p className={listas.nota}>Conselho com fisioterapeutas vinculados não pode ser excluído.</p>}
        </>
      )}
    </div>
  );
}
