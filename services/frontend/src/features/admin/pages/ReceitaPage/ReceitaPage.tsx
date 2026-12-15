import { useState } from 'react';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { LineChart } from '../../../../components/ui/LineChart/LineChart';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { Bento, Celula, NumeroGrande, Numeros, Reserva } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { dataAbreviada } from '../../../clinicas/tempo';
import { competenciaAtual, mudarCompetencia } from '../../../folha/formato';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import type { CobrancaDeAssinatura, ReceitaAdmin } from '../../types';
import { contagem, nomeDoMes, pontosDaReceita, reaisCurtos, topoDaRegua } from './receita';
import styles from './ReceitaPage.module.css';

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const SITUACAO: Record<CobrancaDeAssinatura['situacao'], { rotulo: string; tom?: 'ok' | 'aviso' }> = {
  PAGA: { rotulo: 'Paga', tom: 'ok' },
  PENDENTE: { rotulo: 'Pendente', tom: 'aviso' },
  FALHOU: { rotulo: 'Falhou', tom: 'aviso' },
};

/**
 * A receita das assinaturas das clínicas (pedido do Lucas, 21/10/2026), lida por mês
 * como os Pagamentos da folha: o `SeletorDeMes` na ponta do console. Em bento:
 *
 * - em destaque, o que foi recebido no mês escolhido, com quantas cobranças e quanto foi
 *   de cupom;
 * - a receita recorrente (a soma do preço das assinaturas em dia, hoje);
 * - as assinaturas por situação;
 * - o recebido nos doze meses até o escolhido, em linha (anda no tempo);
 * - a recorrente por plano, em barras (compara planos);
 * - as cobranças do mês, só leitura.
 *
 * Com o gateway simulado, a etiqueta "Ambiente de teste" fica ao lado do título (ASS-A12):
 * o dinheiro é de teste e não pode parecer dado. Sem o módulo de assinaturas no
 * servidor, a resposta é `disponivel: false` e a tela diz isso, sem zero inventado.
 */
export function ReceitaPage() {
  const atual = competenciaAtual();
  const [competencia, setCompetencia] = useState(atual);
  const consulta = useAdminConsulta<ReceitaAdmin>(`/api/admin/receita?competencia=${competencia}`);
  const r = consulta.dados;
  const pronta = r?.disponivel ? r : null;
  const topo = pronta ? topoDaRegua(pronta.porMes.map((m) => m.total)) : 1;
  const mes = nomeDoMes(competencia);

  return (
    <div className={secoes.pagina}>
      <BarraDaAba
        titulo="Receita"
        etiqueta={pronta?.modoTeste && <span className={styles.etiqueta}>Ambiente de teste</span>}
        periodo={
          r?.disponivel === false ? undefined : (
            <SeletorDeMes
              ano={Number(competencia.slice(0, 4))}
              mes={Number(competencia.slice(5, 7)) - 1}
              aoMudar={(passo) => setCompetencia(mudarCompetencia(competencia, passo))}
              noLimite={competencia >= atual}
              aoHoje={() => setCompetencia(atual)}
            />
          )
        }
      />

      {consulta.erro && (
        <Callout tom="erro" role="alert">
          {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}

      {r?.disponivel === false ? (
        <Bento>
          <Celula area="indisponivel" id="receita-indisponivel" icone="payments" titulo="Ainda sem receita">
            <p className={styles.frase}>A receita aparece quando as assinaturas das clínicas estiverem no ar. Até lá, não há cobrança para somar.</p>
          </Celula>
        </Bento>
      ) : (
        <Bento className={styles.areas}>
          <Celula area="recebido" destaque>
            {pronta ? (
              <NumeroGrande
                icone="payments"
                rotulo={`Recebido em ${mes}`}
                valor={<Valor valor={pronta.recebidoNoMes} />}
                detalhe={[
                  pronta.cobrancasPagasNoMes === 1 ? '1 cobrança paga' : `${pronta.cobrancasPagasNoMes} cobranças pagas`,
                  pronta.descontosNoMes > 0 ? `${REAIS.format(pronta.descontosNoMes)} em cupons` : null,
                ]
                  .filter(Boolean)
                  .join(', ')}
              />
            ) : (
              <Reserva altura="7.5rem" rotulo="Carregando o recebido" />
            )}
          </Celula>

          <Celula area="recorrente">
            {pronta ? (
              <NumeroGrande icone="autorenew" rotulo="Receita recorrente" valor={<Valor valor={pronta.recorrenteMensal} />} detalhe="por mês, das assinaturas em dia hoje" />
            ) : (
              <Reserva altura="7.5rem" rotulo="Carregando a receita recorrente" />
            )}
          </Celula>

          <Celula area="assinaturas" id="receita-assinaturas" icone="receipt_long" titulo="Assinaturas" nota="hoje">
            {pronta ? (
              <Numeros
                itens={[
                  { rotulo: 'Ativas', valor: pronta.assinaturas.ativas, icone: 'how_to_reg' },
                  { rotulo: 'Em atraso', valor: pronta.assinaturas.emAtraso, icone: 'event_busy', detalhe: 'renovação falhou' },
                  { rotulo: 'Aguardando', valor: pronta.assinaturas.aguardando, icone: 'hourglass_top', detalhe: 'o primeiro pagamento' },
                  {
                    rotulo: 'Encerradas',
                    valor: pronta.assinaturas.canceladas + pronta.assinaturas.vencidas,
                    icone: 'cancel',
                    detalhe: `${contagem(pronta.assinaturas.canceladas, 'cancelada', 'canceladas')}, ${contagem(pronta.assinaturas.vencidas, 'vencida', 'vencidas')}`,
                  },
                ]}
              />
            ) : (
              <Reserva altura="12rem" rotulo="Carregando as assinaturas" />
            )}
          </Celula>

          <Celula area="meses" id="receita-meses" icone="trending_up" titulo="Recebido por mês" nota="12 meses">
            {pronta ? (
              <LineChart
                preencher
                rotulo={`Receita recebida por mês, nos doze meses até ${mes}`}
                pontos={pontosDaReceita(pronta.porMes)}
                maximo={topo}
                marcas={[0, topo]}
                formatar={reaisCurtos}
                vazio="Nenhuma cobrança paga no período."
              />
            ) : (
              <Reserva altura="12rem" rotulo="Carregando o recebido por mês" />
            )}
          </Celula>

          <Celula area="planos" id="receita-planos" icone="workspace_premium" titulo="Por plano" nota="em dia">
            {pronta ? (
              <BarChart
                unidade="assinaturas"
                vazio="Nenhuma assinatura em dia."
                dados={pronta.porPlano.map((p) => ({ id: p.plano, rotulo: p.plano, valor: p.assinaturas, detalhe: reaisCurtos(p.recorrente), descricao: `${p.plano}: ${p.assinaturas} em dia, ${REAIS.format(p.recorrente)} por mês` }))}
              />
            ) : (
              <Reserva altura="12rem" rotulo="Carregando os planos" />
            )}
          </Celula>

          <Celula area="cobrancas" id="receita-cobrancas" icone="receipt_long" titulo="Cobranças do mês" nota={pronta ? String(pronta.cobrancas.length) : undefined}>
            {!pronta ? (
              <Reserva altura="12rem" rotulo="Carregando as cobranças" />
            ) : pronta.cobrancas.length === 0 ? (
              <p className={styles.frase}>Nenhuma cobrança em {mes}.</p>
            ) : (
              <ul className={styles.cobrancas}>
                {pronta.cobrancas.map((c) => (
                  <li key={c.id}>
                    <span className={styles.quem}>
                      {c.clinica.nome}
                      <span>
                        Plano {c.plano} · {dataAbreviada(c.quando)}
                        {c.desconto > 0 && ` · ${REAIS.format(c.desconto)} de cupom`}
                      </span>
                    </span>
                    <span className={styles.quanto}>
                      <Valor valor={c.valor} />
                      <span className={`${secoes.chip} ${styles.chip}`} data-tom={SITUACAO[c.situacao].tom}>
                        {SITUACAO[c.situacao].rotulo}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Celula>
        </Bento>
      )}
    </div>
  );
}
