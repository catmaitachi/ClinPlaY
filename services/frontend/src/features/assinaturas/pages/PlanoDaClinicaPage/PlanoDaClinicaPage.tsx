import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { mensagemDeErro } from '../../../clinicas/api';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { dataAbreviada } from '../../../clinicas/tempo';
import { cancelarPlano, caminhos, conferirAssinatura, cotar, trocarDePlano } from '../../api';
import { cotacaoPorExtenso, usoDoLimite } from '../../cotacao';
import { useAssinaturaAoVivo } from '../../hooks/useAssinaturaAoVivo';
import type { AssinaturaDaClinica, Cotacao, PlanoDoCatalogo, TipoDeLimite } from '../../types';
import styles from './PlanoDaClinicaPage.module.css';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moeda = (v: number) => reais.format(v);
const LIMITES: ReadonlyArray<{ tipo: TipoDeLimite; rotulo: string }> = [
  { tipo: 'PROFISSIONAIS', rotulo: 'Profissionais' },
  { tipo: 'PACIENTES', rotulo: 'Pacientes' },
  { tipo: 'ACOMPANHAMENTOS', rotulo: 'Acompanhamentos' },
  { tipo: 'EXERCICIOS', rotulo: 'Exercícios' },
];
const preco = (p: PlanoDoCatalogo) => (p.precoMensal === 0 ? 'Grátis' : `${moeda(p.precoMensal)} por mês`);

/**
 * O plano da clínica (entrega 2), só do RESPONSÁVEL, como Pagamentos: o plano que vale, o
 * uso de cada limite, a troca esperando o Mercado Pago e o catálogo para trocar. Trocar
 * para um plano pago leva à página do Mercado Pago; o plano novo só vale quando a consulta
 * confirmar, e esta página relê sozinha enquanto espera.
 */
export function PlanoDaClinicaPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.clinica.cargo.responsavel) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  return <Conteudo clinicaId={clinicaId} />;
}

function Conteudo({ clinicaId }: { clinicaId: string }) {
  const { assinatura, erro, recarregar } = useAssinaturaAoVivo(clinicaId);
  const catalogo = useConsulta<PlanoDoCatalogo[]>(caminhos.catalogo, mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const [escolhido, setEscolhido] = useState<PlanoDoCatalogo | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const navigate = useNavigate();

  async function conferir() {
    if ((await acao.executar(() => conferirAssinatura(clinicaId), 'Conferido com o Mercado Pago.')).ok) recarregar();
  }
  async function cancelar() {
    if ((await acao.executar(() => cancelarPlano(clinicaId), 'Plano cancelado.')).ok) {
      setCancelando(false);
      recarregar();
    }
  }

  const vigente = assinatura?.vigente ?? null;
  const outros = (catalogo.dados ?? []).filter((p) => p.id !== vigente?.plano.id);

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Plano" />

      {assinatura?.modoTeste && (
        <Callout tom="info">Ambiente de teste: as cobranças são do sandbox do Mercado Pago e nenhum dinheiro circula.</Callout>
      )}
      {erro && (
        <Callout tom="erro" role="alert">
          {erro}{' '}
          <Pilula icone="repeat" onClick={recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {acao.erro && !escolhido && (
        <Callout tom="erro" role="alert">
          {acao.erro}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {acao.sucesso}
      </p>

      {!assinatura && !erro && <div className={styles.esqueleto} role="status" aria-busy="true" aria-label="Carregando o plano" />}

      {assinatura?.pendente && (
        <section className={styles.pendente} aria-labelledby="troca-pendente">
          <h2 id="troca-pendente" className={styles.subtitulo}>
            Troca para {assinatura.pendente.plano.nome} esperando o pagamento
          </h2>
          <p className={styles.frase}>
            O plano novo vale assim que o Mercado Pago confirmar. Até lá, a clínica segue no plano atual. Sem pagamento em 7 dias, a troca expira.
          </p>
          <div className={styles.acoes}>
            {assinatura.pendente.link && (
              <ButtonLink {...(assinatura.pendente.link.startsWith('/') ? { to: assinatura.pendente.link } : { href: assinatura.pendente.link })} variant="primary" inline>
                Continuar no Mercado Pago
              </ButtonLink>
            )}
            <Button variant="link" inline disabled={acao.enviando} onClick={() => void conferir()}>
              Já paguei
            </Button>
          </div>
        </section>
      )}

      {vigente && <Vigente vigente={vigente} aoCancelar={() => setCancelando(true)} enviando={acao.enviando} />}
      {assinatura && <Uso uso={assinatura.uso} />}

      {outros.length > 0 && (
        <section className={styles.catalogo} aria-labelledby="outros-planos">
          <h2 id="outros-planos" className={styles.subtitulo}>
            Outros planos
          </h2>
          <ul className={styles.cartoes}>
            {outros.map((p) => (
              <li key={p.id} className={styles.cartao}>
                <h3 className={styles.nomeDoPlano}>{p.nome}</h3>
                <p className={styles.preco}>{preco(p)}</p>
                {p.descricao && <p className={styles.frase}>{p.descricao}</p>}
                <ul className={styles.limites}>
                  {LIMITES.map((l) => (
                    <li key={l.tipo}>
                      {p.limites[l.tipo].toLocaleString('pt-BR')} {l.rotulo.toLocaleLowerCase('pt-BR')}
                    </li>
                  ))}
                  {p.estatisticasConsolidadas && <li>Estatísticas de várias clínicas juntas</li>}
                </ul>
                <Pilula icone="workspace_premium" aria-haspopup="dialog" disabled={acao.enviando || !!assinatura?.pendente} onClick={() => setEscolhido(p)}>
                  Escolher {p.nome}
                </Pilula>
              </li>
            ))}
          </ul>
        </section>
      )}

      {escolhido && (
        <Troca
          clinicaId={clinicaId}
          plano={escolhido}
          aoFechar={() => setEscolhido(null)}
          aoTrocar={(link) => {
            // Link interno (a demo) vai pelo roteador: recarregar a página recriaria o mundo da demo.
            if (link?.startsWith('/')) navigate(link);
            else if (link) window.location.assign(link);
            else {
              setEscolhido(null);
              recarregar();
            }
          }}
        />
      )}

      <Dialogo aberto={cancelando} titulo="Cancelar o plano" aoFechar={() => setCancelando(false)}>
        <p className={styles.frase}>
          O plano continua valendo até {vigente?.fimDoCiclo ? dataAbreviada(vigente.fimDoCiclo) : 'o fim do período pago'}. Depois, a clínica volta ao plano grátis, e o que passar dos
          limites dele fica sem poder crescer até a clínica contratar de novo.
        </p>
        {acao.erro && (
          <Callout tom="erro" role="alert">
            {acao.erro}
          </Callout>
        )}
        <AcoesDoDialogo>
          <Button variant="link" inline disabled={acao.enviando} onClick={() => setCancelando(false)}>
            Manter o plano
          </Button>
          <Button variant="perigo" inline disabled={acao.enviando} onClick={() => void cancelar()}>
            Cancelar o plano
          </Button>
        </AcoesDoDialogo>
      </Dialogo>
    </div>
  );
}

const SITUACAO: Record<NonNullable<AssinaturaDaClinica['vigente']>['situacao'], string> = {
  AGUARDANDO_PAGAMENTO: 'Esperando pagamento',
  ATIVA: 'Ativo',
  EM_ATRASO: 'Pagamento em atraso',
  CANCELADA: 'Cancelado',
  VENCIDA: 'Vencido',
};

function Vigente({ vigente, aoCancelar, enviando }: { vigente: NonNullable<AssinaturaDaClinica['vigente']>; aoCancelar: () => void; enviando: boolean }) {
  const gratis = vigente.plano.precoMensal === 0;
  const fim = vigente.fimDoCiclo ? dataAbreviada(vigente.fimDoCiclo) : null;
  return (
    <section className={styles.vigente} aria-labelledby="plano-atual">
      <div className={styles.cabeca}>
        <h2 id="plano-atual" className={styles.nomeAtual}>
          {vigente.plano.nome}
        </h2>
        <span className={styles.situacao} data-tom={vigente.situacao === 'ATIVA' ? 'ok' : 'aviso'}>
          {SITUACAO[vigente.situacao]}
        </span>
      </div>
      <p className={styles.preco}>{gratis ? 'Grátis' : `${moeda(vigente.valorRecorrente)} por mês`}</p>
      {!gratis && vigente.situacao === 'ATIVA' && fim && (
        <p className={styles.frase}>
          Próxima cobrança em {fim}
          {vigente.cobrancasComDesconto > 0 && `, ainda com o desconto do cupom em ${vigente.cobrancasComDesconto === 1 ? 'mais 1 cobrança' : `mais ${vigente.cobrancasComDesconto} cobranças`}`}.
        </p>
      )}
      {vigente.situacao === 'CANCELADA' && fim && <p className={styles.frase}>Vale até {fim}. Depois, a clínica volta ao plano grátis.</p>}
      {vigente.situacao === 'EM_ATRASO' && (
        <Callout tom="aviso">A última cobrança não passou. O Mercado Pago tenta de novo; sem pagamento em 7 dias, a clínica volta ao plano grátis.</Callout>
      )}
      {!gratis && vigente.situacao !== 'CANCELADA' && (
        <div className={styles.acoes}>
          <Pilula icone="cancel" tom="perigo" aria-haspopup="dialog" disabled={enviando} onClick={aoCancelar}>
            Cancelar plano
          </Pilula>
        </div>
      )}
    </section>
  );
}

function Uso({ uso }: { uso: AssinaturaDaClinica['uso'] }) {
  return (
    <section className={styles.uso} aria-labelledby="uso-do-plano">
      <h2 id="uso-do-plano" className={styles.subtitulo}>
        Uso do plano
      </h2>
      <ul className={styles.barras}>
        {LIMITES.map((l) => {
          const u = uso.find((x) => x.tipo === l.tipo);
          if (!u) return null;
          const { atingido } = usoDoLimite(u.usado, u.limite);
          return (
            <li key={l.tipo} className={styles.barra} data-atingido={atingido || undefined}>
              <span className={styles.rotulo} id={`uso-${l.tipo}`}>
                {l.rotulo}
              </span>
              <span className={styles.conta}>
                <strong>{u.usado.toLocaleString('pt-BR')}</strong> de {u.limite.toLocaleString('pt-BR')}
              </span>
              <progress className={styles.progresso} value={Math.min(u.usado, u.limite)} max={u.limite} aria-labelledby={`uso-${l.tipo}`} />
              {atingido && <span className={styles.aviso}>No limite: troque de plano para crescer.</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Troca({ clinicaId, plano, aoFechar, aoTrocar }: { clinicaId: string; plano: PlanoDoCatalogo; aoFechar: () => void; aoTrocar: (link: string | null) => void }) {
  const acao = useAcao(mensagemDeErro);
  const [cupom, setCupom] = useState('');
  const [cotacao, setCotacao] = useState<{ cupom: string; valor: Cotacao } | null>(null);
  const pedido = { planoId: plano.id, ...(cupom.trim() ? { cupom: cupom.trim() } : {}) };
  const cotada = cotacao?.cupom === cupom.trim() ? cotacao.valor : null;

  async function verPreco() {
    const r = await acao.executar(() => cotar(clinicaId, pedido), '');
    if (r.ok && r.valor) setCotacao({ cupom: cupom.trim(), valor: r.valor });
  }
  async function confirmar() {
    const r = await acao.executar(() => trocarDePlano(clinicaId, pedido), plano.precoMensal === 0 ? `A clínica passou ao plano ${plano.nome}.` : '');
    if (r.ok && r.valor) aoTrocar(r.valor.link);
  }

  return (
    <Dialogo aberto titulo={`Trocar para ${plano.nome}`} aoFechar={aoFechar}>
      <div className={styles.troca}>
        {plano.precoMensal > 0 && (
          <TextField label="Cupom" hint="opcional" value={cupom} onChange={(e) => setCupom(e.target.value)} maxLength={40} autoComplete="off" />
        )}
        {cotada ? (
          <p className={styles.cotacao} role="status">
            {cotacaoPorExtenso(cotada, moeda)}
          </p>
        ) : (
          plano.precoMensal > 0 && (
            <Button variant="link" inline disabled={acao.enviando} onClick={() => void verPreco()}>
              Ver o preço
            </Button>
          )
        )}
        {acao.erro && (
          <Callout tom="erro" role="alert">
            {acao.erro}
          </Callout>
        )}
        <p className={styles.frase}>
          {plano.precoMensal === 0
            ? 'O plano grátis vale na hora. Se a clínica tem plano pago, a cobrança dele para.'
            : 'Você vai para a página do Mercado Pago autorizar a cobrança mensal. O plano novo vale quando o Mercado Pago confirmar.'}
        </p>
      </div>
      <AcoesDoDialogo>
        <Button variant="link" inline disabled={acao.enviando} onClick={aoFechar}>
          Voltar
        </Button>
        <Button variant="primary" inline disabled={acao.enviando || (plano.precoMensal > 0 && !cotada)} onClick={() => void confirmar()}>
          {plano.precoMensal === 0 ? 'Trocar agora' : 'Confirmar e pagar'}
        </Button>
      </AcoesDoDialogo>
    </Dialogo>
  );
}
