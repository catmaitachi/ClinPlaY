import { useState, type CSSProperties } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { EsqueletoDeLista } from '../../../../components/ui/Esqueleto/Esqueleto';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { dataAbreviada } from '../../../clinicas/tempo';
import { excluirCupom, salvarCupom } from '../../api';
import { FormularioCupom } from '../../components/FormularioCupom/FormularioCupom';
import { ROTULO_CUPOM } from '../../constants';
import { useAdminAcao } from '../../hooks/useAdminAcao';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import { useBuscaAdiada } from '../../hooks/useBuscaAdiada';
import type { Cupom, CupomRequest, PaginaAdmin, PlanoAdmin } from '../../types';
import listas from '../listas.module.css';
import styles from './CuponsPage.module.css';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const valor = (c: Cupom) => (c.tipo === 'PERCENTUAL' ? `${c.desconto}%` : reais.format(c.desconto));
/* O desconto e por quantas cobranças: "20%", "20% por 3 meses". */
const desconto = (c: Cupom) => (c.duracaoMeses > 1 ? `${valor(c)} por ${c.duracaoMeses} meses` : valor(c));
const validade = (c: Cupom) =>
  c.inicio && c.fim ? `${dataAbreviada(c.inicio)} a ${dataAbreviada(c.fim)}` : c.fim ? `Até ${dataAbreviada(c.fim)}` : c.inicio ? `Desde ${dataAbreviada(c.inicio)}` : 'Sem prazo';
const TOM: Record<Cupom['situacao'], 'ok' | 'aviso' | undefined> = { ATIVO: 'ok', AGENDADO: 'aviso', EXPIRADO: undefined, DESATIVADO: undefined };

/**
 * Os cupons para planos de clínicas, no molde das listas do painel: o console (busca e
 * "Novo cupom") e uma linha por cupom, que abre a edição em janela. Excluir mora dentro
 * dessa janela, com confirmação: é uma ação sobre o cupom aberto, não sobre a lista.
 */
export function CuponsPage() {
  const [filtros, setFiltros] = useState({ busca: '', pagina: 0 });
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  // O catálogo só é pedido com a janela aberta: quem só olha a lista não paga a requisição.
  const planos = useAdminConsulta<PlanoAdmin[]>(aberto !== null ? '/api/admin/planos' : null);
  const consulta = useAdminConsulta<PaginaAdmin<Cupom>>(`/api/admin/cupons?${new URLSearchParams({ busca: filtros.busca, pagina: String(filtros.pagina) })}`);
  const acao = useAdminAcao();
  const realce = useRealceDeslizante<HTMLUListElement>(`.${listas.linha}`);
  const [busca, setBusca] = useBuscaAdiada(filtros.busca, (termo) => {
    setFiltros({ busca: termo, pagina: 0 });
    setAberto(null);
  });
  const editado = aberto && aberto !== 'novo' ? consulta.dados?.itens.find((c) => c.id === aberto) : undefined;
  const dados = consulta.dados;

  function abrir(id: string | null) {
    setAberto(id);
    setConfirmando(false);
    acao.limpar();
  }
  async function salvar(cupom: Cupom | undefined, dados: CupomRequest) {
    if (await acao.executar(() => salvarCupom(cupom?.id, dados), cupom ? 'Cupom atualizado.' : 'Cupom criado.')) {
      setAberto(null);
      consulta.recarregar();
    }
  }
  async function excluir(id: string) {
    if (await acao.executar(() => excluirCupom(id), 'Cupom excluído.')) {
      abrir(null);
      setFiltros({ ...filtros, pagina: 0 });
      consulta.recarregar();
    }
  }

  return (
    <div className={secoes.pagina}>
      <BarraDaAba
        titulo="Cupons"
        busca={{ rotulo: 'Buscar cupons', placeholder: 'Código ou descrição', valor: busca, aoMudar: setBusca }}
      >
        <Pilula icone="add" aria-haspopup="dialog" disabled={acao.enviando} onClick={() => abrir('novo')}>
          Novo cupom
        </Pilula>
      </BarraDaAba>

      {acao.erro && aberto === null && (
        <Callout tom="erro" role="alert">
          {acao.erro}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {acao.sucesso}
      </p>

      {/* Criar e editar abrem em janela (pedido do Lucas, 19/10/2026: o que abre formulário é pop-up). */}
      <Dialogo aberto={aberto !== null} titulo={editado ? `Editar ${editado.codigo}` : 'Novo cupom'} largura="largo" aoFechar={() => abrir(null)}>
        <div className={styles.janela}>
          {acao.erro && (
            <Callout tom="erro" role="alert">
              {acao.erro}
            </Callout>
          )}
          <FormularioCupom key={aberto ?? ''} cupom={editado} planos={planos.dados} erroDosPlanos={planos.erro} enviando={acao.enviando} onSalvar={(d) => void salvar(editado, d)} />
          {editado && (
            <div className={styles.zonaDeRisco}>
              {confirmando ? (
                <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${editado.codigo}`}>
                  <p className={listas.nota}>
                    Excluir <strong>{editado.codigo}</strong>? Não dá para desfazer. Para guardar as regras, desative o cupom em vez de excluir.
                  </p>
                  <div className={styles.acoes}>
                    <Button inline variant="link" disabled={acao.enviando} onClick={() => setConfirmando(false)}>
                      Cancelar
                    </Button>
                    <Button inline variant="perigo" size="sm" disabled={acao.enviando} onClick={() => void excluir(editado.id)}>
                      Confirmar exclusão
                    </Button>
                  </div>
                </div>
              ) : (
                <Pilula icone="delete" tom="perigo" disabled={acao.enviando} onClick={() => setConfirmando(true)}>
                  Excluir cupom
                </Pilula>
              )}
            </div>
          )}
        </div>
      </Dialogo>

      {consulta.erro && (
        <Callout tom="erro" role="alert">
          {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {consulta.carregando && <EsqueletoDeLista rotulo="Carregando os cupons" linhas={5} />}

      {dados &&
        (dados.itens.length === 0 ? (
          filtros.busca ? (
            <SemResultado termo={filtros.busca} aoLimparBusca={() => setBusca('')} dica="A busca casa com o código e a descrição do cupom." />
          ) : (
            <p className={secoes.vazio}>Nenhum cupom cadastrado. Crie o primeiro em "Novo cupom".</p>
          )
        ) : (
          <>
            <ul ref={realce.ref} className={`${secoes.tabela} ${realce.classe}`} style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(6rem, 0.5fr) minmax(11rem, 0.9fr) 8rem' } as CSSProperties}>
              <li className={secoes.cabecalho} aria-hidden="true">
                <span className={secoes.rotulo}>Cupom</span>
                <span className={secoes.rotulo}>Desconto</span>
                <span className={secoes.rotulo}>Validade</span>
                <span className={secoes.rotulo} data-direita>
                  Situação
                </span>
              </li>
              {dados.itens.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`${secoes.registro} ${listas.linha}`}
                    aria-haspopup="dialog"
                    aria-label={`Editar ${c.codigo}`}
                    disabled={acao.enviando}
                    onClick={() => abrir(c.id)}
                  >
                    <span className={secoes.avatar} data-inativo={c.situacao === 'DESATIVADO' || c.situacao === 'EXPIRADO' || undefined} aria-hidden="true">
                      <Simbolo nome="redeem" tamanho={1.1} />
                    </span>
                    <span className={secoes.principal}>
                      {c.codigo}
                      <span className={secoes.secundario}>{c.descricao || 'Sem descrição'}</span>
                      <span className={`${secoes.secundario} ${secoes.soEstreita}`}>
                        {desconto(c)}, {validade(c).toLocaleLowerCase('pt-BR')}
                      </span>
                    </span>
                    <span className={secoes.coluna}>
                      <strong>{desconto(c)}</strong>
                    </span>
                    <span className={secoes.coluna}>{validade(c)}</span>
                    <span className={secoes.chips}>
                      <span className={`${secoes.chip} ${listas.chip}`} data-tom={TOM[c.situacao]}>
                        {ROTULO_CUPOM[c.situacao]}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Paginacao
              pagina={filtros.pagina + 1}
              totalPaginas={Math.ceil(dados.total / dados.porPagina)}
              total={dados.total}
              porPagina={dados.porPagina}
              unidade="cupons"
              onMudar={(p) => {
                setFiltros({ ...filtros, pagina: p - 1 });
                abrir(null);
              }}
            />
          </>
        ))}
    </div>
  );
}
