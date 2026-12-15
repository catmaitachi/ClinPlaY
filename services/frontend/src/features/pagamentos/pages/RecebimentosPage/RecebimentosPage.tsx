import { useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { mensagemDeErro } from '../../../clinicas/api';
import { BarraDaAba, GrupoDeFiltro } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { Ficha } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { combina } from '../../../clinicas/busca';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { caminhos, desconectarConta, iniciarConexao } from '../../api';
import { EtiquetaDoPagamento } from '../../components/EtiquetaDoPagamento/EtiquetaDoPagamento';
import { quando } from '../../rotulos';
import type { ContaDeRecebimento, PagamentoDaClinica, Pagina, StatusPagamento } from '../../types';
import styles from './RecebimentosPage.module.css';

type Filtro = 'todos' | 'NAO_PAGO' | StatusPagamento;

/** Não pago é o que nunca virou dinheiro: pendente, expirado ou cancelado. O reembolsado foi pago antes. */
const NAO_PAGOS: ReadonlyArray<StatusPagamento> = ['PENDENTE', 'EXPIRADO', 'CANCELADO'];
const combinaFiltro = (p: PagamentoDaClinica, f: Filtro) => f === 'todos' || (f === 'NAO_PAGO' ? NAO_PAGOS.includes(p.status) : p.status === f);

const STATUS: ReadonlyArray<{ id: StatusPagamento; nome: string }> = [
  { id: 'PAGO', nome: 'Pagos' },
  { id: 'PENDENTE', nome: 'Pendentes' },
  { id: 'EXPIRADO', nome: 'Expirados' },
  { id: 'CANCELADO', nome: 'Cancelados' },
  { id: 'REEMBOLSADO', nome: 'Reembolsados' },
];

/**
 * Pagamentos (porta da página do Isaias): a tabela do que os pacientes pagaram, com busca e
 * filtro, e a conta do Mercado Pago num pop-up (`spec/modulos/pagamentos.md`). É só do
 * RESPONSÁVEL, e não de quem tem uma permissão: o dinheiro é da clínica, e a spec dá o
 * recebimento e o reembolso a ele. O servidor recusa os outros do mesmo jeito.
 *
 * Sem conta, o convite a conectar fica na página (a tecla 3D, a ação da tela): conectar leva
 * ao Mercado Pago, na mesma aba. A pessoa entra com a conta da clínica, autoriza o ClinPlaY e
 * volta por `/mercadopago/retorno`, que conclui e a traz de volta para cá com o aviso. Com conta,
 * o botão "Conta" do console abre os dados dela, "Trocar de conta" e "Desconectar".
 *
 * Busca e filtro valem para a página carregada da tabela; a paginação é do servidor.
 */
export function RecebimentosPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.clinica.cargo.responsavel) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  return <Conteudo clinicaId={clinicaId} />;
}

function Conteudo({ clinicaId }: { clinicaId: string }) {
  const { state } = useLocation() as { state: { aviso?: string } | null };
  const conta = useConsulta<ContaDeRecebimento>(caminhos.conta(clinicaId), mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const [janela, setJanela] = useState<'conta' | 'desconectar' | null>(null);
  const [pagina, setPagina] = useState(0);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const lista = useConsulta<Pagina<PagamentoDaClinica>>(caminhos.daClinica(clinicaId, pagina), mensagemDeErro);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${secoes.registro}`);
  const navigate = useNavigate();
  const c = conta.dados;
  const dados = lista.dados;

  /* Página inteira, e não o roteador: o destino é o Mercado Pago. Na demo a volta é interna e
     vai pelo roteador, para a recarga não recriar o mundo da demo. */
  async function conectar() {
    const r = await acao.executar(() => iniciarConexao(clinicaId), '');
    if (!r.ok) return;
    if (r.valor.url.startsWith('/')) navigate(r.valor.url);
    else window.location.assign(r.valor.url);
  }

  async function desconectar() {
    const r = await acao.executar(() => desconectarConta(clinicaId), 'Conta do Mercado Pago desconectada.');
    if (r.ok) {
      setJanela(null);
      conta.recarregar();
    }
  }

  const conectada = Boolean(c?.conectada && c.detalhe);
  const buscados = dados?.itens.filter((p) => combina(busca, p.paciente.nome, p.profissionalNome)) ?? [];
  const achados = buscados.filter((p) => combinaFiltro(p, filtro));
  const contagem = (id: Exclude<Filtro, 'todos'>) => buscados.filter((p) => combinaFiltro(p, id)).length;
  const temLinhas = Boolean(dados && dados.total > 0);

  return (
    <div className={secoes.pagina}>
      <BarraDaAba
        titulo="Pagamentos"
        etiqueta={
          c && (
            <span className={styles.situacao} data-tom={conectada ? 'ok' : undefined}>
              {conectada ? 'Mercado Pago conectado' : 'Sem conta conectada'}
            </span>
          )
        }
        busca={temLinhas ? { rotulo: 'Buscar pagamentos', placeholder: 'Paciente ou profissional', valor: busca, aoMudar: setBusca } : undefined}
        filtros={
          temLinhas
            ? {
                ativos: Number(filtro !== 'todos'),
                aoLimpar: () => setFiltro('todos'),
                conteudo: (
                  <GrupoDeFiltro<Filtro>
                    legenda="Situação"
                    valor={filtro}
                    aoMudar={setFiltro}
                    opcoes={[{ id: 'todos' as const, nome: 'Todos', n: buscados.length }, ...[{ id: 'NAO_PAGO' as const, nome: 'Não pagos' }, ...STATUS].map((s) => ({ ...s, n: contagem(s.id) }))].filter(
                      (o) => o.id === 'todos' || o.n > 0 || o.id === filtro,
                    )}
                  />
                ),
              }
            : undefined
        }
      >
        {conectada && (
          <Pilula icone="account_balance" aria-haspopup="dialog" onClick={() => setJanela('conta')}>
            Conta
          </Pilula>
        )}
      </BarraDaAba>

      {state?.aviso && <Callout tom="sucesso">{state.aviso}</Callout>}
      {conta.erro && <Callout tom="erro">{conta.erro}</Callout>}
      {acao.erro && janela === null && <Callout tom="erro">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso">{acao.sucesso}</Callout>}

      {c && !c.disponivel && <Callout tom="aviso">Os pagamentos não estão configurados neste ambiente. Fale com quem administra o sistema.</Callout>}

      {c?.disponivel && !conectada && (
        <section className={styles.conectar} aria-labelledby="conectar">
          <h2 id="conectar" className={styles.titulo}>
            Receba pela plataforma
          </h2>
          {c.detalhe?.precisaReconectar && (
            <Callout tom="aviso">O Mercado Pago encerrou o acesso à conta da clínica. Conecte de novo para voltar a receber.</Callout>
          )}
          <p className={styles.frase}>
            Você entra no Mercado Pago com a conta da clínica e autoriza o ClinPlaY a cobrar em nome dela. O pagamento de cada
            acompanhamento cai direto lá, sem nenhuma parte para a plataforma.
          </p>
          <div>
            <Button type="button" variant="primary" inline onClick={() => void conectar()} disabled={acao.enviando}>
              {acao.enviando ? 'Abrindo o Mercado Pago…' : 'Conectar Mercado Pago'}
            </Button>
          </div>
        </section>
      )}

      {lista.erro && <Callout tom="erro">{lista.erro}</Callout>}
      {lista.carregando && !dados && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os pagamentos" />}
      {dados && dados.total === 0 && <p className={styles.frase}>Nenhum pagamento ainda. Eles aparecem quando um paciente aceita um acompanhamento com preço.</p>}

      {temLinhas && achados.length === 0 && (
        <SemResultado termo={busca} filtros={Number(filtro !== 'todos')} aoLimparBusca={() => setBusca('')} aoLimparFiltros={() => setFiltro('todos')} dica="Busque pelo paciente ou pelo profissional." />
      )}

      {achados.length > 0 && (
        <ul
          ref={realce.ref}
          className={`${secoes.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(7rem, 0.8fr) 6.5rem minmax(8rem, 1fr)' } as CSSProperties}
        >
          <li className={secoes.cabecalho} aria-hidden="true">
            <span className={secoes.rotulo}>Paciente</span>
            <span className={secoes.rotulo}>Data</span>
            <span className={secoes.rotulo} data-direita>
              Valor
            </span>
            <span className={secoes.rotulo} data-direita>
              Situação
            </span>
          </li>
          {achados.map((p) => (
            <li key={p.id}>
              <Link to={`/clinicas/${clinicaId}/tratamentos/${p.acompanhamentoId}`} className={secoes.registro}>
                <span className={secoes.avatar} aria-hidden="true">
                  <RetratoDoPaciente nome={p.paciente.nome} avatar={p.paciente.avatar} />
                </span>
                <span className={secoes.principal}>
                  {p.paciente.nome}
                  <span className={secoes.secundario}>{p.profissionalNome}</span>
                </span>
                <span className={secoes.coluna}>{quando(p.pagoEm ?? p.criadoEm)}</span>
                <span className={`${secoes.coluna} ${styles.valor}`}>
                  <Valor valor={p.valor} />
                </span>
                <span className={secoes.chips}>
                  <span className={`${secoes.soEstreita} ${styles.valor}`}>
                    <Valor valor={p.valor} />
                  </span>
                  <EtiquetaDoPagamento pagamento={p} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {dados && dados.total > dados.porPagina && (
        <Paginacao
          pagina={pagina + 1}
          totalPaginas={Math.ceil(dados.total / dados.porPagina)}
          total={dados.total}
          porPagina={dados.porPagina}
          unidade="pagamentos"
          onMudar={(p) => setPagina(p - 1)}
        />
      )}

      <Dialogo aberto={janela === 'conta'} titulo="Conta do Mercado Pago" aoFechar={() => setJanela(null)}>
        <div className={styles.janela}>
          {c?.detalhe && (
            <Ficha
              titulo="Conta"
              icone="account_balance"
              itens={[
                { rotulo: 'Mercado Pago', valor: c.detalhe.conta ?? '' },
                ...(c.detalhe.conectadaEm ? [{ rotulo: 'Conectada em', valor: quando(c.detalhe.conectadaEm) }] : []),
                { rotulo: 'Ambiente', valor: c.detalhe.modoTeste ? 'Teste, sem dinheiro de verdade' : 'Produção' },
              ]}
            />
          )}
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setJanela('desconectar')} disabled={acao.enviando}>
              Desconectar
            </Button>
            <Button type="button" variant="primary" size="sm" inline onClick={() => void conectar()} disabled={acao.enviando}>
              {acao.enviando ? 'Abrindo…' : 'Trocar de conta'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>

      <Dialogo aberto={janela === 'desconectar'} titulo="Desconectar a conta" aoFechar={() => setJanela(null)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>Acompanhamentos com preço ficam indisponíveis até outra conta ser conectada. O que já foi pago continua aqui.</p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setJanela('conta')} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void desconectar()} disabled={acao.enviando}>
              {acao.enviando ? 'Desconectando…' : 'Desconectar'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </div>
  );
}
