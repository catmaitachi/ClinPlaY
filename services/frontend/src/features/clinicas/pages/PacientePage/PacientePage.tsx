import { useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoPaciente, mensagemDeErro } from '../../api';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { RetratoDoPaciente } from '../../components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta } from '../../tempo';
import type { DetalheDoPaciente } from '../../types';
import styles from '../detalhe.module.css';

/**
 * O paciente na clínica: contato (escondido no modo seguro), os acompanhamentos dele
 * aqui e a gestão do vínculo. Para quem tem a permissão de pacientes (CLI-12).
 */
export function PacientePage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoPaciente>(caminhoDoPaciente(aberta.clinicaId, vinculoId), mensagemDeErro);
  const p = useUltimoValor(consulta.dados);
  const escondido = 'Escondido no modo seguro';

  return (
    <div className={styles.pagina}>
      <ButtonLink to={`/clinicas/${aberta.clinicaId}/pacientes`} variant="link" inline className={styles.voltar}>
        <ArrowLeftIcon size={16} aria-hidden="true" />
        Pacientes
      </ButtonLink>

      {consulta.carregando && !p && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o paciente" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {p && (
        <>
          <header className={styles.cabeca}>
            <span className={styles.avatar} data-inativo={!p.ativo || undefined} aria-hidden="true">
              <RetratoDoPaciente nome={p.nome} avatar={p.avatar} />
            </span>
            <div className={styles.identidade}>
              <h1 className={styles.titulo}>{p.nome}</h1>
              <div className={styles.chips}>
                <span className={styles.chip} data-tom={p.ativo ? 'ok' : undefined}>
                  {p.ativo ? 'Vínculo ativo' : 'Vínculo desativado'}
                </span>
              </div>
            </div>
          </header>

          <dl className={styles.ficha}>
            <div>
              <dt>E-mail</dt>
              <dd>{p.email ?? escondido}</dd>
            </div>
            <div>
              <dt>Telefone</dt>
              <dd>{p.telefone ?? escondido}</dd>
            </div>
            <div>
              <dt>Nascimento</dt>
              <dd>{p.nascimento ? dataCompleta(p.nascimento) : escondido}</dd>
            </div>
            <div>
              <dt>Paciente desde</dt>
              <dd>{dataCompleta(p.desde)}</dd>
            </div>
          </dl>

          <section className={styles.bloco} aria-labelledby="tratamentos-do-paciente">
            <h2 id="tratamentos-do-paciente" className={styles.subtitulo}>
              Acompanhamentos nesta clínica
            </h2>
            <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.profissional }))} />
          </section>

          {p.podeGerir && (
            <section className={styles.bloco} aria-labelledby="vinculo-do-paciente">
              <h2 id="vinculo-do-paciente" className={styles.subtitulo}>
                Vínculo com a clínica
              </h2>
              <GestaoDoVinculo
                ativo={p.ativo}
                nome={p.nome}
                caminho={caminhoDoPaciente(aberta.clinicaId, p.vinculoId)}
                consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica, e os acompanhamentos dele aqui ficam suspensos até você reativar.`}
                aoMudar={() => {
                  consulta.recarregar();
                  aberta.recarregar();
                }}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
