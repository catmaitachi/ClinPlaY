import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { hojeISO } from '../../../acompanhamentos/formato';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { CAMINHO_MINHAS_CONSULTAS } from '../../api';
import { ConsultaDoPaciente } from '../../components/ConsultaDoPaciente/ConsultaDoPaciente';
import type { MinhaConsulta } from '../../types';
import styles from './MinhasConsultasPage.module.css';

/**
 * As consultas do paciente em todas as clínicas (AGE-07, AGE-L5): as que vêm, da mais
 * próxima para a mais distante, com confirmar (nas 24 horas antes) e cancelar; embaixo,
 * as que passaram ou foram canceladas, só para consulta. Desde 15/11/2026 o paciente
 * também marca (RF30): a tecla dourada na faixa leva a `/consultas/marcar`. Dourada, e
 * não verde, porque está sobre o verde da faixa, e é o único chamado dourado da tela.
 */
export function MinhasConsultasPage() {
  const consultas = useConsulta<MinhaConsulta[]>(CAMINHO_MINHAS_CONSULTAS, mensagemDeErro);
  const hoje = hojeISO();
  const todas = consultas.dados ?? [];
  const proximas = todas.filter((c) => c.podeCancelar).sort((a, b) => a.quando.localeCompare(b.quando));
  const anteriores = todas.filter((c) => !c.podeCancelar).sort((a, b) => b.quando.localeCompare(a.quando));

  return (
    <div className={styles.pagina}>
      {/* A volta ao início é a barra do paciente, sempre à mão: a faixa leva só o título. */}
      <FaixaVerde>
        <h1 className={styles.titulo}>Suas consultas</h1>
        <ButtonLink to="/consultas/marcar" variant="accent" inline className={styles.marcar}>
          <Simbolo nome="event_available" tamanho={1.25} />
          Marcar consulta
        </ButtonLink>
        <h2 id="proximas" className={styles.subtituloClaro}>
          Próximas
        </h2>
      </FaixaVerde>

      <section className={styles.secao} aria-labelledby="proximas">
        {consultas.erro && <Callout tom="erro">{consultas.erro}</Callout>}
        {!consultas.dados && !consultas.erro && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando as consultas" />}
        {consultas.dados &&
          (proximas.length === 0 ? (
            <p className={styles.vazio}>
              <span className={styles.vazioIcone}>
                <Simbolo nome="calendar_month" tamanho={2} />
              </span>
              Nenhuma consulta marcada.
            </p>
          ) : (
            <ol className={styles.lista}>
              {proximas.map((c) => (
                <li key={c.id}>
                  <ConsultaDoPaciente consulta={c} hoje={hoje} aoMudar={consultas.recarregar} />
                </li>
              ))}
            </ol>
          ))}
      </section>

      {anteriores.length > 0 && (
        <section className={styles.secao} aria-labelledby="anteriores">
          <h2 id="anteriores" className={styles.subtitulo}>
            Anteriores e canceladas
          </h2>
          <ol className={styles.lista}>
            {anteriores.map((c) => (
              <li key={c.id}>
                <ConsultaDoPaciente consulta={c} hoje={hoje} aoMudar={consultas.recarregar} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
