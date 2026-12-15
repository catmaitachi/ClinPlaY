import { useState } from 'react';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { DateField } from '../../../../components/ui/DateField/DateField';
import { LineChart } from '../../../../components/ui/LineChart/LineChart';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useAuth } from '../../../auth/useAuth';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { Bento, Celula, NumeroGrande, Numeros, Reserva } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { ROTULO_PAPEL } from '../../../profile/constants';
import { PedidosDeAdministrador } from '../../components/PedidosDeAdministrador/PedidosDeAdministrador';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import type { ConselhoAdmin, Cupom, EstatisticasUsuarios, PaginaAdmin } from '../../types';
import { pontosDosCadastros } from '../cadastros';
import styles from './AdminPage.module.css';

const quantas = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
const DIA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const dia = (iso: string) => DIA.format(new Date(`${iso}T12:00:00`)).replace(/\./g, '');

/**
 * A visão geral da administração, que absorveu as estatísticas (pedido do Lucas,
 * 21/10/2026: "mescle estatísticas com visão geral"). Em bento, no desenho do painel
 * do profissional:
 *
 * - em destaque, os acompanhamentos ativos somando todas as clínicas: o número que diz
 *   se o produto está sendo usado (só o número, a pedido; o administrador não vê dado
 *   de saúde, então não há o que abrir dele);
 * - as clínicas (ativas, desativadas, equipes e pacientes), levando à aba Clínicas;
 * - as contas: com acesso, a situação e a divisão por papel;
 * - conselhos e cupons;
 * - os cadastros por mês, com o período na própria célula (ele muda só esse gráfico).
 *
 * O que o servidor ainda não conta vem `null` e a célula diz isso, nunca zero (ADM-11).
 * Cada célula espera o dado dela com a `Reserva`, no tamanho do que vem.
 */
export function AdminPage() {
  const { usuario } = useAuth();
  const [periodo, setPeriodo] = useState({ inicio: '', fim: '' });
  const [rascunho, setRascunho] = useState(periodo);
  const estatisticas = useAdminConsulta<EstatisticasUsuarios>(`/api/admin/estatisticas?${new URLSearchParams(Object.entries(periodo).filter(([, v]) => v))}`);
  const conselhos = useAdminConsulta<ConselhoAdmin[]>('/api/admin/conselhos');
  const cupons = useAdminConsulta<PaginaAdmin<Cupom>>('/api/admin/cupons?pagina=0');
  const e = estatisticas.dados;
  const c = e?.clinicas;
  const a = e?.assinaturas ?? null;
  // O plano pago com mais clínicas; o Gratuito, onde toda clínica começa, não diz nada aqui.
  const maiorPlano = a?.porPlano.find((p) => p.plano !== 'Gratuito');
  const mudouPeriodo = rascunho.inicio !== periodo.inicio || rascunho.fim !== periodo.fim;
  const maiorCadastro = Math.max(1, ...(e?.cadastros.map((x) => x.total) ?? []));

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo={usuario ? `Olá, ${usuario.nome.split(' ')[0]}` : 'Visão geral'} />

      {estatisticas.erro && (
        <Callout tom="erro" role="alert">
          {estatisticas.erro}{' '}
          <Pilula icone="repeat" onClick={estatisticas.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}

      <PedidosDeAdministrador />

      <Bento className={styles.areas}>
        <Celula area="uso" destaque>
          {e ? (
            <NumeroGrande
              icone="clinical_notes"
              rotulo="Acompanhamentos ativos"
              valor={e.acompanhamentosAtivos === null ? 'Sem dado' : e.acompanhamentosAtivos.toLocaleString('pt-BR')}
              detalhe={e.acompanhamentosAtivos === null ? 'o servidor ainda não conta' : 'somando todas as clínicas'}
            />
          ) : (
            <Reserva altura="7.5rem" rotulo="Carregando os acompanhamentos" />
          )}
        </Celula>

        <Celula area="ativas">
          {e ? (
            <NumeroGrande icone="how_to_reg" rotulo="Contas com acesso" valor={e.totais.ativos.toLocaleString('pt-BR')} detalhe={`de ${quantas(e.totais.total, 'cadastrada', 'cadastradas')}`} />
          ) : (
            <Reserva altura="7.5rem" rotulo="Carregando as contas" />
          )}
        </Celula>

        <Celula area="clinicas" id="visao-clinicas" icone="domain" titulo="Clínicas" nota={c ? quantas(c.total, 'cadastrada', 'cadastradas') : undefined}>
          {!e ? (
            <Reserva altura="12rem" rotulo="Carregando as clínicas" />
          ) : c ? (
            <Numeros
              itens={[
                { rotulo: 'Ativas', valor: c.ativas, icone: 'domain', para: '/admin/clinicas' },
                { rotulo: 'Desativadas', valor: c.desativadas, icone: 'domain_disabled', para: '/admin/clinicas', detalhe: c.desativadas ? 'pelo administrador' : null },
                { rotulo: 'Profissionais', valor: c.profissionais, icone: 'badge', detalhe: 'nas equipes ativas' },
                { rotulo: 'Pacientes', valor: c.pacientes, icone: 'groups', detalhe: 'vinculados' },
              ]}
            />
          ) : (
            <p className={styles.semDado}>Ainda sem dado: o servidor não conta as clínicas.</p>
          )}
        </Celula>

        <Celula area="conselhos">
          {conselhos.dados ? (
            <NumeroGrande
              icone="verified"
              rotulo="Conselhos"
              valor={conselhos.dados.length}
              detalhe={quantas(conselhos.dados.reduce((s, x) => s + x.fisioterapeutas, 0), 'fisioterapeuta vinculado', 'fisioterapeutas vinculados')}
            />
          ) : (
            <Reserva altura="7.5rem" rotulo="Carregando os conselhos" />
          )}
        </Celula>

        <Celula area="cupons">
          {cupons.dados ? (
            <NumeroGrande icone="redeem" rotulo="Cupons" valor={cupons.dados.total} detalhe={cupons.dados.total === 1 ? 'cadastrado' : 'cadastrados'} />
          ) : (
            <Reserva altura="7.5rem" rotulo="Carregando os cupons" />
          )}
        </Celula>

        <Celula area="situacao" id="visao-situacao" icone="how_to_reg" titulo="Situação das contas">
          {e ? (
            <Numeros
              itens={[
                { rotulo: 'Ativas', valor: e.totais.ativos, icone: 'how_to_reg', detalhe: 'acesso liberado', para: '/admin/usuarios' },
                { rotulo: 'Bloqueadas', valor: e.totais.bloqueados, icone: 'block', para: '/admin/usuarios' },
                { rotulo: 'Inativas', valor: e.totais.inativos, icone: 'work_off', para: '/admin/usuarios' },
                { rotulo: 'Desativadas', valor: e.totais.desabilitados, icone: 'visibility_off', detalhe: 'pelo próprio usuário', para: '/admin/usuarios' },
              ]}
            />
          ) : (
            <Reserva altura="12rem" rotulo="Carregando a situação das contas" />
          )}
        </Celula>

        <Celula area="assinaturas" id="visao-assinaturas" icone="workspace_premium" titulo="Assinaturas"
          nota={a ? `${quantas(a.porSituacao.ATIVA + a.porSituacao.EM_ATRASO + a.porSituacao.CANCELADA, 'clínica em plano pago', 'clínicas em plano pago')}` : undefined}>
          {!e ? (
            <Reserva altura="12rem" rotulo="Carregando as assinaturas" />
          ) : a ? (
            <Numeros
              itens={[
                { rotulo: 'Em dia', valor: a.porSituacao.ATIVA, icone: 'workspace_premium', para: '/admin/receita', detalhe: maiorPlano ? `mais em ${maiorPlano.plano}` : null },
                { rotulo: 'Em atraso', valor: a.porSituacao.EM_ATRASO, icone: 'schedule', para: '/admin/receita', detalhe: a.porSituacao.EM_ATRASO ? 'voltam ao grátis em 7 dias' : null },
                { rotulo: 'Esperando pagamento', valor: a.porSituacao.AGUARDANDO_PAGAMENTO, icone: 'hourglass_top', detalhe: 'trocas em curso' },
                { rotulo: 'Canceladas', valor: a.porSituacao.CANCELADA, icone: 'cancel', detalhe: 'valem até o fim do período' },
              ]}
            />
          ) : (
            <p className={styles.semDado}>Ainda sem dado: o servidor não conta as assinaturas.</p>
          )}
        </Celula>

        <Celula area="papel" id="visao-papel" icone="badge" titulo="Contas por papel">
          {e ? (
            <BarChart unidade="contas" dados={e.porPapel.map((p) => ({ id: p.papel, rotulo: ROTULO_PAPEL[p.papel], valor: p.total }))} />
          ) : (
            <Reserva altura="12rem" rotulo="Carregando os papéis" />
          )}
        </Celula>

        <Celula area="cadastros" id="visao-cadastros" icone="trending_up" titulo="Cadastros por mês" nota={e ? `${dia(e.inicio)} a ${dia(e.fim)}` : undefined}>
          <form
            className={styles.periodo}
            onSubmit={(ev) => {
              ev.preventDefault();
              setPeriodo(rascunho);
            }}
          >
            <DateField label="Início" value={rascunho.inicio} onChange={(inicio) => setRascunho({ ...rascunho, inicio })} />
            <DateField label="Fim" value={rascunho.fim} onChange={(fim) => setRascunho({ ...rascunho, fim })} />
            <Pilula type="submit" icone="tune" disabled={!mudouPeriodo}>
              Aplicar período
            </Pilula>
          </form>
          <p className={styles.dica}>Sem datas, os últimos 12 meses. O período muda só este gráfico.</p>
          {e ? (
            <LineChart preencher rotulo="Contas cadastradas por mês" pontos={pontosDosCadastros(e.cadastros)} maximo={maiorCadastro} marcas={[0, maiorCadastro]} vazio="Nenhum cadastro no período." />
          ) : (
            <Reserva altura="12rem" rotulo="Carregando os cadastros" />
          )}
        </Celula>
      </Bento>
    </div>
  );
}
