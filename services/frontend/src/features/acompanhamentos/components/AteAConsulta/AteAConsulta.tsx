import { useState } from 'react';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraAteAConsulta } from '../../../engajamento/components/BarraAteAConsulta/BarraAteAConsulta';
import { quandoEhAConsulta } from '../../formato';
import type { AcompanhamentoDto } from '../../types';
import { FormularioDeConsulta } from '../FormularioDeConsulta/FormularioDeConsulta';
import styles from './AteAConsulta.module.css';

type Props = {
  a: AcompanhamentoDto;
  hoje: string;
  /** Marcar ou trocar a consulta; ausente para quem só lê (a paciente). */
  aoMudar?: (a: AcompanhamentoDto) => void;
};

/**
 * A consulta e a barra até ela, juntas (ENG-03, ACO-13): o dia marcado em
 * destaque, a barra embaixo e, para o profissional do acompanhamento, a ação de
 * marcar ou trocar ao lado do título, numa janela que desce do topo. A barra mede
 * o caminho até ESTA data, então as duas ficam no mesmo lugar.
 */
export function AteAConsulta({ a, hoje, aoMudar }: Props) {
  const [aberta, setAberta] = useState(false);
  const pode = aoMudar && a.podeEditar && a.meu && a.situacao === 'ATIVO';
  const quando = a.proximaConsulta && quandoEhAConsulta(a.proximaConsulta, hoje);

  return (
    <div className={styles.bloco}>
      <div className={styles.cabeca}>
        <div className={styles.titulos}>
          <h2 className={styles.rotulo}>Até a consulta</h2>
          <p className={styles.quando} data-vazio={!quando || undefined}>
            <Simbolo nome="calendar_month" tamanho={1.1} />
            {quando ? quando.charAt(0).toUpperCase() + quando.slice(1) : 'Sem consulta marcada'}
          </p>
        </div>
        {pode && (
          <Pilula icone="calendar_month" onClick={() => setAberta(true)}>
            {a.proximaConsulta ? 'Trocar' : 'Marcar'}
          </Pilula>
        )}
      </div>

      <BarraAteAConsulta barra={a.barra} tamanho="grande" />

      {pode && (
        <Dialogo aberto={aberta} titulo={a.proximaConsulta ? 'Trocar a consulta' : 'Marcar a consulta'} largura="largo" aoFechar={() => setAberta(false)}>
          <FormularioDeConsulta
            a={a}
            hoje={hoje}
            aoCancelar={() => setAberta(false)}
            aoSalvar={(novo) => {
              setAberta(false);
              aoMudar(novo);
            }}
          />
        </Dialogo>
      )}
    </div>
  );
}
