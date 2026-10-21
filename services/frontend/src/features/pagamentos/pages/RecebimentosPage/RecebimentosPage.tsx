import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { mensagemDeErro } from '../../../clinicas/api';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../../clinicas/contexto';
import detalhe from '../../../clinicas/pages/detalhe.module.css';
import { caminhos, desconectarConta, iniciarConexao } from '../../api';
import { EtiquetaDoPagamento } from '../../components/EtiquetaDoPagamento/EtiquetaDoPagamento';
import { quando, temValorADevolver } from '../../rotulos';
import type { ContaDeRecebimento, PagamentoDaClinica, Pagina } from '../../types';
import styles from './RecebimentosPage.module.css';

/**
 * Recebimentos (porta da página do Isaias): a conta do Mercado Pago em que a clínica
 * recebe e os pagamentos dos acompanhamentos (`spec/modulos/pagamentos.md`). É só do
 * RESPONSÁVEL, e não de quem tem uma permissão: o dinheiro é da clínica, e a spec dá o
 * recebimento e o reembolso a ele. O servidor recusa os outros do mesmo jeito.
 *
 * Conectar leva ao Mercado Pago, na mesma aba (a tecla 3D, a ação da tela quando não há
 * conta). A pessoa entra com a conta da clínica, autoriza o ClinPlaY e volta por
 * `/mercadopago/retorno`, que conclui e a traz de volta para cá com o aviso.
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
  const [desconectando, setDesconectando] = useState(false);
  const navigate = useNavigate();
  const c = conta.dados;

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
      setDesconectando(false);
      conta.recarregar();
    }
  }

  const conectada = Boolean(c?.conectada && c.detalhe);

  return (
    <div className={detalhe.pagina}>
      <CabecaDoDetalhe
        retrato={<Simbolo nome="receipt_long" tamanho={1.5} />}
        titulo="Recebimentos"
        chips={c && <Chip tom={conectada ? 'ok' : undefined}>{conectada ? 'Mercado Pago conectado' : 'Sem conta conectada'}</Chip>}
        acoes={
          conectada && (
            <>
              <Pilula icone="repeat" onClick={() => void conectar()} disabled={acao.enviando}>
                Trocar de conta
              </Pilula>
              <Pilula icone="block" tom="perigo" aria-haspopup="dialog" onClick={() => setDesconectando(true)}>
                Desconectar
              </Pilula>
            </>
          )
        }
      />

      {state?.aviso && <Callout tom="sucesso">{state.aviso}</Callout>}
      {conta.erro && <Callout tom="erro">{conta.erro}</Callout>}
      {acao.erro && !desconectando && <Callout tom="erro">{acao.erro}</Callout>}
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

      {c &&
        (conectada && c.detalhe ? (
          <DuasColunas
            lado={
              <Ficha
                titulo="Conta"
                icone="domain"
                itens={[
                  { rotulo: 'Mercado Pago', valor: c.detalhe.conta ?? '' },
                  ...(c.detalhe.conectadaEm ? [{ rotulo: 'Conectada em', valor: quando(c.detalhe.conectadaEm) }] : []),
                  { rotulo: 'Ambiente', valor: c.detalhe.modoTeste ? 'Teste, sem dinheiro de verdade' : 'Produção' },
                ]}
              />
            }
          >
            <Pagamentos clinicaId={clinicaId} />
          </DuasColunas>
        ) : (
          <Pagamentos clinicaId={clinicaId} />
        ))}

      <Dialogo aberto={desconectando} titulo="Desconectar a conta" aoFechar={() => setDesconectando(false)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>Acompanhamentos com preço ficam indisponíveis até outra conta ser conectada. O que já foi pago continua aqui.</p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setDesconectando(false)} disabled={acao.enviando}>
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

/** Os pagamentos da clínica, mais recentes primeiro. Cada linha leva ao acompanhamento, onde ficam as ações. */
function Pagamentos({ clinicaId }: { clinicaId: string }) {
  const [pagina, setPagina] = useState(0);
  const consulta = useConsulta<Pagina<PagamentoDaClinica>>(caminhos.daClinica(clinicaId, pagina), mensagemDeErro);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${detalhe.item}`);
  const dados = consulta.dados;

  return (
    <Bloco id="recebimentos-pagamentos" icone="payments" titulo="Pagamentos">
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
      {consulta.carregando && !dados && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {dados && dados.total === 0 && <p className={styles.frase}>Nenhum pagamento ainda. Eles aparecem quando um paciente aceita um acompanhamento com preço.</p>}
      {dados && dados.total > 0 && (
        <>
          <ul ref={realce.ref} className={`${detalhe.lista} ${realce.classe}`}>
            {dados.itens.map((p) => (
              <li key={p.id}>
                <Link to={`/clinicas/${clinicaId}/tratamentos/${p.acompanhamentoId}`} className={`${detalhe.item} ${styles.linha}`}>
                  <span className={detalhe.itemNome}>
                    {p.paciente.nome}
                    <span className={detalhe.itemDetalhe}>
                      {p.profissionalNome}, {quando(p.pagoEm ?? p.criadoEm)}
                      {temValorADevolver(p) ? ', com valor a devolver' : ''}
                    </span>
                  </span>
                  <EtiquetaDoPagamento pagamento={p} />
                  <span className={styles.valor}>
                    <Valor valor={p.valor} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {dados.total > dados.porPagina && (
            <Paginacao
              pagina={pagina + 1}
              totalPaginas={Math.ceil(dados.total / dados.porPagina)}
              total={dados.total}
              porPagina={dados.porPagina}
              unidade="pagamentos"
              onMudar={(p) => setPagina(p - 1)}
            />
          )}
        </>
      )}
    </Bloco>
  );
}
