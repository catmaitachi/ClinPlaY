import { useState } from 'react';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { FormularioDeConsulta } from '../../../agenda/components/FormularioDeConsulta/FormularioDeConsulta';
import { BarraDaSemana } from '../../../engajamento/components/BarraDaSemana/BarraDaSemana';
import { diasEntre } from '../../formato';
import type { AcompanhamentoDto } from '../../types';
import styles from './AteAConsulta.module.css';

type Props = {
  a: AcompanhamentoDto;
  hoje: string;
  /** Marcou ou trocou: a tela relê. Ausente para quem só lê (a paciente). */
  aoMudar?: () => void;
  /**
   * A barra dos últimos 7 dias ao lado da consulta: só na vista da paciente (pedido do
   * Lucas, 21/10/2026). O profissional lê o andamento no gráfico de adesão por semana,
   * e dois números de janelas diferentes lado a lado se contradiriam.
   */
  comAdesao?: boolean;
};

const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const SEMANA_CURTA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "09:30" mais a duração: "10:20". */
function fimDe(hora: string, duracao: number) {
  const total = Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5)) + duracao;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** "hoje", "amanhã", "em 3 dias". */
function quantoFalta(dias: number) {
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  return `em ${dias} dias`;
}

/**
 * A célula de cima do acompanhamento (redesenhada em 21/10/2026): de um lado, a
 * próxima consulta como uma folha de calendário (o dia da semana, o número e o mês;
 * a de hoje preenchida) com a data por extenso, a hora e quanto falta; do outro, só
 * na vista da paciente, a adesão dos últimos 7 dias em barra (ENG-L1). Larga, as duas
 * metades ficam lado a lado com um fio no meio; estreita, uma sobre a outra.
 *
 * Revisto em 22/10/2026 para ocupar a célula inteira: a ação ("Trocar" ou "Marcar
 * consulta") sobe para o canto do rótulo, a folha estica na altura da célula e o texto
 * se divide em cima (data e hora) e embaixo (quanto falta e a confirmação), rente ao pé
 * da folha.
 *
 * Sem consulta, a folha vira um poço vazio com o calendário riscado e a frase diz o
 * que fazer: o profissional ganha "Marcar consulta" ali mesmo; a paciente lê que a
 * clínica marca. Marcar daqui é o formulário da agenda com o paciente e o tratamento
 * já escolhidos, e trocar remarca aquela consulta (AGE-L2).
 */
export function AteAConsulta({ a, hoje, aoMudar, comAdesao = false }: Props) {
  const [aberta, setAberta] = useState(false);
  // A consulta pode ser de um acompanhamento que ainda espera o paciente ou o pagamento (AGE-L2, revista).
  const pode =
    aoMudar && a.podeEditar && a.meu && (a.situacao === 'ATIVO' || a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO');
  const quando = a.proximaConsulta;
  const trocar = Boolean(quando && a.proximaConsultaId);
  const dia = quando ? new Date(`${quando.slice(0, 10)}T12:00:00`) : null;
  const dias = quando ? diasEntre(hoje, quando) : 0;

  return (
    <div className={styles.caixa}>
      <div className={styles.bloco} data-com-adesao={comAdesao || undefined}>
        <section className={styles.consulta} aria-labelledby={`consulta-${a.id}`}>
          {/* A ação mora no canto do rótulo: o corpo fica livre para a folha e o texto ocuparem a célula. */}
          <div className={styles.cabeca}>
            <h2 id={`consulta-${a.id}`} className={styles.rotulo}>
              Próxima consulta
            </h2>
            {pode && (
              <Pilula icone={quando ? 'calendar_month' : 'add'} onClick={() => setAberta(true)}>
                {quando ? 'Trocar' : 'Marcar consulta'}
              </Pilula>
            )}
          </div>

          {dia && quando ? (
            <div className={styles.marcada}>
              {/* Uma folha de calendário de destacar: a faixa do mês em cima, o número e o dia
                  da semana embaixo. A de hoje tem a faixa verde e diz "hoje". */}
              <span className={styles.folha} data-hoje={dias <= 0 || undefined} aria-hidden="true">
                <span className={styles.folhaMes}>{dias <= 0 ? 'hoje' : MESES[dia.getMonth()].slice(0, 3)}</span>
                <span className={styles.folhaNumero}>{dia.getDate()}</span>
                <span className={styles.folhaSemana}>{SEMANA_CURTA[dia.getDay()]}</span>
              </span>
              <div className={styles.texto}>
                <div className={styles.quando}>
                  <p className={styles.data}>
                    {SEMANA[dia.getDay()]}, {dia.getDate()} de {MESES[dia.getMonth()]}
                  </p>
                  <p className={styles.hora}>
                    <Simbolo nome="schedule" tamanho={1} />
                    {quando.slice(11, 16)}
                    {a.proximaConsultaDuracao !== null && <> às {fimDe(quando.slice(11, 16), a.proximaConsultaDuracao)}</>}
                  </p>
                </div>
                {/* Embaixo, rente ao pé da folha: quanto falta (hoje a folha já diz) e a confirmação
                    do paciente (AGE-L5). Confirmada, a etiqueta verde de feito; sem ela e com a
                    consulta até amanhã, quem atende lê que ainda falta. */}
                <div className={styles.pe}>
                  {dias > 0 && (
                    <span className={styles.falta} data-perto={dias <= 1 || undefined}>
                      {quantoFalta(dias)}
                    </span>
                  )}
                  {a.proximaConsultaConfirmada ? (
                    <span className={styles.confirmacao} data-tom="ok">
                      <Simbolo nome="check" tamanho={1} />
                      Presença confirmada
                    </span>
                  ) : (
                    pode &&
                    dias <= 1 && (
                      <span className={styles.confirmacao}>
                        <Simbolo nome="hourglass_top" tamanho={1} />
                        Ainda sem confirmação do paciente
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.vazia} role="status">
              <span className={styles.poco} aria-hidden="true">
                <Simbolo nome="event_busy" tamanho={1.6} />
              </span>
              <div className={styles.textoVazio}>
                <p className={styles.tituloVazio}>Sem consulta marcada</p>
                <p className={styles.fraseVazia}>
                  {pode ? 'Marque a próxima para o paciente saber quando volta.' : 'Quando a clínica marcar a próxima, ela aparece aqui.'}
                </p>
              </div>
            </div>
          )}
        </section>

        {comAdesao && (
          <section className={styles.adesao} aria-labelledby={`adesao-${a.id}`}>
            <h2 id={`adesao-${a.id}`} className={styles.rotulo}>
              Últimos 7 dias
            </h2>
            <BarraDaSemana adesao={a.adesao} tamanho="grande" />
          </section>
        )}

        {pode && (
          <Dialogo aberto={aberta} titulo={trocar ? 'Trocar a consulta' : 'Marcar a consulta'} largura="largo" aoFechar={() => setAberta(false)}>
            <FormularioDeConsulta
              clinicaId={a.clinica.id}
              hoje={hoje}
              modo={
                trocar
                  ? {
                      tipo: 'remarcar',
                      consultaId: a.proximaConsultaId!,
                      quando: a.proximaConsulta!,
                      paciente: a.paciente.nome,
                    }
                  : {
                      tipo: 'nova',
                      fixo: {
                        paciente: a.paciente.nome,
                        acompanhamentoId: a.id,
                        tratamento: a.titulo,
                      },
                    }
              }
              aoCancelar={() => setAberta(false)}
              aoConcluir={() => {
                setAberta(false);
                aoMudar();
              }}
            />
          </Dialogo>
        )}
      </div>
    </div>
  );
}
