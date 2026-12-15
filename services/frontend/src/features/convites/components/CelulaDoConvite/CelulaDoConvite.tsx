import { useState, type ReactNode } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { convidarPaciente } from '../../api';
import { estadoDoEnvio } from '../../envio';
import type { ConviteDto } from '../../types';
import styles from './CelulaDoConvite.module.css';

type Props = {
  clinicaId: string;
  /** O paciente da clínica sem conta. */
  vinculoId: string;
  convite: ConviteDto | null;
  titulo: ReactNode;
  /** O que acontece quando ele entrar, dito por quem usa a célula. */
  frase?: ReactNode;
  /** `h2` no bento do acompanhamento, `h3` dentro de uma ficha. */
  nivel?: 2 | 3;
  aoMudar: () => void;
};

/**
 * O convite de um paciente sem conta, para a equipe (CLI-L1): se e por onde o link saiu,
 * "Reenviar" (ou "Convidar", sem convite ainda) e "Copiar link", para mandar por conta
 * própria quando o envio falha ou não há canal (CLI-A19). Mora no acompanhamento que espera
 * o paciente e na ficha do paciente.
 *
 * Material: superfície branca com fio, como as células do bento; as ações são pílulas de
 * apoio, porque a ação principal da tela é outra.
 */
export function CelulaDoConvite({ clinicaId, vinculoId, convite, titulo, frase, nivel = 2, aoMudar }: Props) {
  const acao = useAcao(mensagemDeErro);
  const [copiado, setCopiado] = useState(false);
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  const estado = convite && estadoDoEnvio(convite);

  async function enviar() {
    const r = await acao.executar(() => convidarPaciente(clinicaId, vinculoId), convite ? 'Convite reenviado.' : 'Convite criado.');
    if (r.ok) aoMudar();
  }

  async function copiar(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      acao.avisar(`Copie o link: ${link}`);
    }
  }

  return (
    <section className={styles.bloco} aria-labelledby={`convite-${vinculoId}`}>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome="hourglass_top" tamanho={1.35} />
      </span>
      <div className={styles.texto}>
        <Titulo id={`convite-${vinculoId}`} className={styles.titulo}>
          {titulo}
        </Titulo>
        {frase && <p className={styles.frase}>{frase}</p>}
      </div>

      <div className={styles.pe}>
        {estado ? (
          <p className={styles.estado} data-tom={estado.tom}>
            <Simbolo nome={estado.tom === 'ok' ? 'check' : 'mail'} tamanho={1} />
            {estado.texto}
          </p>
        ) : (
          <p className={styles.estado} data-tom="aviso">
            <Simbolo nome="mail" tamanho={1} />
            Ainda sem convite. Convide para criar a conta.
          </p>
        )}
        <div className={styles.acoes}>
          <Pilula icone={convite ? 'autorenew' : 'person_add'} onClick={() => void enviar()} disabled={acao.enviando}>
            {acao.enviando ? 'Enviando…' : convite ? 'Reenviar' : 'Convidar'}
          </Pilula>
          {convite && (
            <Pilula icone={copiado ? 'check' : 'link'} onClick={() => void copiar(convite.link)}>
              {copiado ? 'Link copiado' : 'Copiar link'}
            </Pilula>
          )}
        </div>
      </div>
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      {acao.sucesso && !acao.erro && (
        <p className={styles.retorno} role="status">
          {acao.sucesso}
        </p>
      )}
      {copiado && (
        <span className={styles.leitor} role="status">
          Link copiado
        </span>
      )}
    </section>
  );
}
