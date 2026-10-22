import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { telefoneLegivel } from '../../../../lib/telefone';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { convidarPaciente } from '../../../convites/api';
import { estadoDoEnvio } from '../../../convites/envio';
import type { ConviteDto } from '../../../convites/types';
import { mensagemDeErro } from '../../../clinicas/api';
import { cancelarConsulta } from '../../api';
import { duracaoTexto } from '../../horarios';
import type { Consulta } from '../../types';
import type { ConsultaMarcada } from '../CalendarioDoMes/CalendarioDoMes';
import { FormularioDeConsulta } from '../FormularioDeConsulta/FormularioDeConsulta';
import styles from './DetalheDaConsulta.module.css';

type Props = {
  /** A consulta aberta; `null` fecha a janela. */
  consulta: ConsultaMarcada | null;
  clinicaId: string;
  hoje: string;
  aoFechar: () => void;
  /** Remarcada ou cancelada: a agenda relê. */
  aoMudar: (consulta: Consulta) => void;
};

type Passo = 'ver' | 'remarcar' | 'cancelar';

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

const fimDe = (quando: string, duracao: number) => {
  const total = Number(quando.slice(11, 13)) * 60 + Number(quando.slice(14, 16)) + duracao;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};


/**
 * Os dados de uma consulta da agenda, numa janela que desce do topo (pedido do Lucas,
 * 19/10/2026: o que abre detalhe é pop-up). Em cima, quando; embaixo, uma ficha de
 * linhas com quem, como falar com ele, o tratamento e quem atende. Quem pode
 * (`editavel`, decidido pelo servidor) remarca ali mesmo, no formulário da agenda, ou
 * cancela depois de confirmar: cancelar não se desfaz, então ganha a tecla de perigo.
 */
export function DetalheDaConsulta({ consulta, clinicaId, hoje, aoFechar, aoMudar }: Props) {
  const [passo, setPasso] = useState<Passo>('ver');
  const cancelar = useAcao(mensagemDeErro);

  function fechar() {
    setPasso('ver');
    cancelar.limpar();
    aoFechar();
  }

  if (!consulta) return <Dialogo aberto={false} titulo="" aoFechar={fechar}>{null}</Dialogo>;
  const c = consulta;
  const titulo = passo === 'remarcar' ? `Remarcar a consulta de ${c.paciente.nome}` : passo === 'cancelar' ? 'Cancelar a consulta?' : c.paciente.nome;

  async function confirmarCancelamento() {
    const r = await cancelar.executar(() => cancelarConsulta(c.id), '');
    if (!r.ok) return;
    aoMudar(r.valor);
    fechar();
  }

  const dia = DIA.format(new Date(`${c.quando.slice(0, 10)}T12:00:00`));
  const linhas: Array<{ icone: NomeSimbolo; rotulo: string; valor: ReactNode }> = [
    {
      icone: 'person',
      rotulo: 'Paciente',
      valor: (
        <>
          {c.paciente.nome}
          {c.paciente.semConta && <span className={styles.etiqueta}>Sem conta</span>}
        </>
      ),
    },
  ];
  if (c.paciente.telefone) linhas.push({ icone: 'call', rotulo: 'Telefone', valor: <a href={`tel:+55${c.paciente.telefone}`}>{telefoneLegivel(c.paciente.telefone)}</a> });
  if (c.paciente.email) linhas.push({ icone: 'mail', rotulo: 'E-mail', valor: <a href={`mailto:${c.paciente.email}`}>{c.paciente.email}</a> });
  linhas.push({
    icone: 'clinical_notes',
    rotulo: 'Tratamento',
    valor: c.tratamento ? (
      c.minha ? <Link to={`/clinicas/${clinicaId}/tratamentos/${c.tratamento.id}`}>{c.tratamento.titulo}</Link> : c.tratamento.titulo
    ) : (
      <span className={styles.vazio}>Sem tratamento</span>
    ),
  });
  linhas.push({ icone: 'badge', rotulo: 'Profissional', valor: c.minha ? `${c.profissional.nome} (você)` : c.profissional.nome });

  const situacao =
    c.situacao === 'CONFIRMADA'
      ? { icone: 'event_available' as const, texto: 'O paciente confirmou a presença.', tom: 'ok' }
      : c.situacao === 'CANCELADA'
        ? { icone: 'event_busy' as const, texto: 'Cancelada.', tom: 'neutro' }
        : null;

  return (
    <Dialogo aberto titulo={titulo} largura={passo === 'remarcar' ? 'largo' : 'estreito'} aoFechar={fechar}>
      {passo === 'remarcar' ? (
        <FormularioDeConsulta
          clinicaId={clinicaId}
          hoje={hoje}
          modo={{ tipo: 'remarcar', consultaId: c.id, quando: c.quando, duracaoMin: c.duracaoMin, paciente: c.paciente.nome, profissionalVinculoId: c.profissional.vinculoId }}
          aoConcluir={(nova) => {
            aoMudar(nova);
            fechar();
          }}
          aoCancelar={() => setPasso('ver')}
        />
      ) : passo === 'cancelar' ? (
        <div className={styles.corpo}>
          <p className={styles.pergunta}>
            A consulta de {c.paciente.nome}, {dia} às {c.quando.slice(11, 16)}, sai da agenda e o horário fica livre.
            {c.situacao === 'CONFIRMADA' && ' O paciente já tinha confirmado a presença.'}
          </p>
          {cancelar.erro && <Callout tom="erro">{cancelar.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setPasso('ver')} disabled={cancelar.enviando}>
              Voltar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void confirmarCancelamento()} disabled={cancelar.enviando}>
              {cancelar.enviando ? 'Cancelando…' : 'Cancelar consulta'}
            </Button>
          </AcoesDoDialogo>
        </div>
      ) : (
        <div className={styles.corpo}>
          <div className={styles.quando}>
            <Simbolo nome="calendar_month" tamanho={1.4} className={styles.iconeGrande} />
            <div>
              <p className={styles.dia}>{dia}</p>
              <p className={styles.hora}>
                {c.quando.slice(11, 16)} às {fimDe(c.quando, c.duracaoMin)} <span className={styles.duracao}>{duracaoTexto(c.duracaoMin)}</span>
              </p>
            </div>
          </div>

          {situacao && (
            <p className={styles.situacao} data-tom={situacao.tom}>
              <Simbolo nome={situacao.icone} tamanho={1.05} />
              {situacao.texto}
            </p>
          )}

          <dl className={styles.ficha}>
            {linhas.map((l) => (
              <div key={l.rotulo} className={styles.linha}>
                <dt className={styles.rotulo}>
                  <Simbolo nome={l.icone} tamanho={1.05} className={styles.icone} />
                  {l.rotulo}
                </dt>
                <dd className={styles.valor}>{l.valor}</dd>
              </div>
            ))}
          </dl>

          {c.paciente.semConta && <ConvidarDaConsulta clinicaId={clinicaId} vinculoId={c.paciente.vinculoId} />}

          {c.editavel ? (
            <AcoesDoDialogo>
              <Button type="button" variant="link" inline onClick={() => setPasso('cancelar')}>
                Cancelar consulta
              </Button>
              <Button type="button" variant="primary" size="sm" inline onClick={() => setPasso('remarcar')}>
                Remarcar
              </Button>
            </AcoesDoDialogo>
          ) : (
            c.situacao !== 'CANCELADA' && (
              <p className={styles.nota}>
                {/* Para quem atende, a única razão de não mexer é o horário já ter passado. */}
                {c.minha ? 'Esta consulta já começou e fica na agenda como histórico.' : 'Só quem atende, ou quem tem a permissão de agenda, muda esta consulta antes de ela começar.'}
              </p>
            )
          )}
        </div>
      )}
    </Dialogo>
  );
}

/**
 * Marcar para quem não tem conta não convida (AGE-L1, revista pela CLI-L1). Aqui o convite
 * é opcional: "Convidar" manda o link para o contato da ficha, e depois diz se saiu.
 */
function ConvidarDaConsulta({ clinicaId, vinculoId }: { clinicaId: string; vinculoId: string }) {
  const acao = useAcao(mensagemDeErro);
  const [convite, setConvite] = useState<ConviteDto | null>(null);
  async function convidar() {
    const r = await acao.executar(() => convidarPaciente(clinicaId, vinculoId), '');
    if (r.ok) setConvite(r.valor);
  }
  return (
    <div className={styles.convite}>
      <p className={styles.nota}>
        {convite ? estadoDoEnvio(convite).texto : 'Ainda sem conta no ClinPlaY. Com o convite, dá para ver as consultas e confirmar a presença.'}
      </p>
      {!convite && (
        <Pilula icone="person_add" onClick={() => void convidar()} disabled={acao.enviando}>
          {acao.enviando ? 'Enviando…' : 'Convidar'}
        </Pilula>
      )}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
    </div>
  );
}
