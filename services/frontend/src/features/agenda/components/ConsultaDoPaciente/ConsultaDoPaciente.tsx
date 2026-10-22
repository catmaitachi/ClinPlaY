import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { cancelarMinhaConsulta, confirmarPresenca } from '../../api';
import { duracaoTexto } from '../../horarios';
import type { MinhaConsulta } from '../../types';
import styles from './ConsultaDoPaciente.module.css';

type Props = { consulta: MinhaConsulta; hoje: string; aoMudar: () => void };

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "hoje, 10:00", "amanhã, 10:00" ou "sex, 23 out, 10:00", sem `Intl` (que põe pontos). */
function quando(iso: string, hoje: string) {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  const amanha = new Date(`${hoje}T12:00:00`);
  amanha.setDate(amanha.getDate() + 1);
  const hora = iso.slice(11, 16);
  if (iso.slice(0, 10) === hoje) return `hoje, ${hora}`;
  if (d.toDateString() === amanha.toDateString()) return `amanhã, ${hora}`;
  return `${SEMANA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}, ${hora}`;
}

/**
 * Uma consulta do paciente (AGE-L5): o bloco de calendário, a clínica, quem atende e o
 * tratamento, e à direita o que dá para fazer AGORA. Nas 24 horas antes, "Confirmar
 * presença" é a tecla verde; antes disso, a tela diz a partir de quando (um texto, não
 * um botão desligado, que o leitor de tela pula sem explicar). Confirmada, a etiqueta
 * verde de feito. Cancelar fica como link e pede confirmação numa janela: não se
 * desfaz, e quem marca de novo é a clínica.
 */
export function ConsultaDoPaciente({ consulta: c, hoje, aoMudar }: Props) {
  const [cancelando, setCancelando] = useState(false);
  const confirmar = useAcao(mensagemDeErro);
  const cancelar = useAcao(mensagemDeErro);
  const dia = new Date(`${c.quando.slice(0, 10)}T12:00:00`);
  const encerrada = c.situacao === 'CANCELADA' || !c.podeCancelar;

  async function confirmarAgora() {
    const r = await confirmar.executar(() => confirmarPresenca(c.id), '');
    if (r.ok) aoMudar();
  }

  async function cancelarAgora() {
    const r = await cancelar.executar(() => cancelarMinhaConsulta(c.id), '');
    if (!r.ok) return;
    setCancelando(false);
    aoMudar();
  }

  return (
    <article className={styles.consulta} data-encerrada={encerrada || undefined}>
      <span className={styles.calendario} data-hoje={c.quando.startsWith(hoje) || undefined} aria-hidden="true">
        <span className={styles.calendarioDia}>{SEMANA[dia.getDay()]}</span>
        <span className={styles.calendarioNumero}>{dia.getDate()}</span>
        <span className={styles.calendarioHora}>{c.quando.slice(11, 16)}</span>
      </span>

      <div className={styles.miolo}>
        <h3 className={styles.titulo}>
          <span className="sr-only">Consulta </span>
          {quando(c.quando, hoje).replace(/^./, (l) => l.toUpperCase())}
          <span className={styles.duracao}> · {duracaoTexto(c.duracaoMin)}</span>
        </h3>
        <p className={styles.onde}>
          <Simbolo nome="domain" tamanho={1} />
          {c.clinica.nome}, com {c.profissional}
        </p>
        {c.tratamento && (
          <p className={styles.onde}>
            <Simbolo nome="clinical_notes" tamanho={1} />
            {c.tratamento.titulo}
          </p>
        )}
        {(confirmar.erro || cancelar.erro) && !cancelando && <Callout tom="erro">{confirmar.erro || cancelar.erro}</Callout>}
      </div>

      <div className={styles.acao}>
        {c.situacao === 'CANCELADA' ? (
          <span className={styles.etiqueta} data-tom="neutro">
            Cancelada
          </span>
        ) : c.situacao === 'CONFIRMADA' ? (
          <span className={styles.etiqueta} data-tom="ok">
            <Simbolo nome="check" tamanho={1} />
            Presença confirmada
          </span>
        ) : c.podeConfirmar ? (
          <Button variant="primary" size="sm" inline onClick={() => void confirmarAgora()} disabled={confirmar.enviando}>
            {confirmar.enviando ? 'Confirmando…' : 'Confirmar presença'}
          </Button>
        ) : (
          c.podeCancelar && (
            <span className={styles.aPartirDe}>
              <Simbolo nome="schedule" tamanho={1} />
              Confirme a partir de {quando(c.confirmaAPartirDe, hoje)}
            </span>
          )
        )}
        {c.podeCancelar && (
          <Button variant="link" size="sm" inline onClick={() => setCancelando(true)}>
            Cancelar
          </Button>
        )}
      </div>

      <Dialogo aberto={cancelando} titulo="Cancelar a consulta?" largura="estreito" aoFechar={() => setCancelando(false)}>
        <div className={styles.janela}>
          <p className={styles.pergunta}>
            A consulta de {quando(c.quando, hoje)} em {c.clinica.nome} sai da agenda. Para marcar outra, fale com a clínica.
          </p>
          {cancelar.erro && <Callout tom="erro">{cancelar.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setCancelando(false)} disabled={cancelar.enviando}>
              Voltar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void cancelarAgora()} disabled={cancelar.enviando}>
              {cancelar.enviando ? 'Cancelando…' : 'Cancelar consulta'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </article>
  );
}
