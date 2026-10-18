import { useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoProfissional, mensagemDeErro } from '../../api';
import { rotuloDoCargo } from '../../cargo';
import { EditorDePermissoes } from '../../components/EditorDePermissoes/EditorDePermissoes';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta } from '../../tempo';
import type { DetalheDoProfissional } from '../../types';
import styles from '../detalhe.module.css';
import { iniciais } from '../iniciais';

/** Um profissional da clínica: dados, os acompanhamentos que ele conduz aqui, permissões (CLI-11) e vínculo. Para quem tem a permissão de profissionais. */
export function ProfissionalPage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoProfissional>(caminhoDoProfissional(aberta.clinicaId, vinculoId), mensagemDeErro);
  const p = useUltimoValor(consulta.dados);
  const recarregar = () => {
    consulta.recarregar();
    aberta.recarregar();
  };

  return (
    <div className={styles.pagina}>
      <ButtonLink to={`/clinicas/${aberta.clinicaId}/profissionais`} variant="link" inline className={styles.voltar}>
        <ArrowLeftIcon size={16} aria-hidden="true" />
        Profissionais
      </ButtonLink>

      {consulta.carregando && !p && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o profissional" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {p && (
        <>
          <header className={styles.cabeca}>
            <span className={styles.avatar} data-inativo={!p.ativo || undefined} aria-hidden="true">
              {iniciais(p.nome)}
            </span>
            <div className={styles.identidade}>
              <h1 className={styles.titulo}>{p.nome}</h1>
              <div className={styles.chips}>
                <span className={styles.chip} data-tom={p.cargo.responsavel ? 'ok' : undefined}>
                  {rotuloDoCargo(p.cargo)}
                </span>
                {!p.ativo && <span className={styles.chip}>Vínculo desativado</span>}
              </div>
            </div>
          </header>

          <dl className={styles.ficha}>
            <div>
              <dt>E-mail</dt>
              <dd>{p.email}</dd>
            </div>
            <div>
              <dt>Na clínica desde</dt>
              <dd>{dataCompleta(p.desde)}</dd>
            </div>
            <div>
              <dt>Acompanhamentos ativos</dt>
              <dd>{p.tratamentosAtivos}</dd>
            </div>
          </dl>

          <section className={styles.bloco} aria-labelledby="tratamentos-do-profissional">
            <h2 id="tratamentos-do-profissional" className={styles.subtitulo}>
              Acompanhamentos nesta clínica
            </h2>
            <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.paciente }))} />
          </section>

          <section className={styles.bloco} aria-labelledby="permissoes-do-profissional">
            <h2 id="permissoes-do-profissional" className={styles.subtitulo}>
              Permissões
            </h2>
            {/* A chave remonta o editor depois de salvar, para ele partir do que o servidor guardou. */}
            <EditorDePermissoes key={p.cargo.permissoes.join()} clinicaId={aberta.clinicaId} profissional={p} aoSalvar={recarregar} />
          </section>

          {p.podeEditar && (
            <section className={styles.bloco} aria-labelledby="vinculo-do-profissional">
              <h2 id="vinculo-do-profissional" className={styles.subtitulo}>
                Vínculo com a clínica
              </h2>
              <GestaoDoVinculo
                ativo={p.ativo}
                nome={p.nome}
                caminho={caminhoDoProfissional(aberta.clinicaId, p.vinculoId)}
                consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica. Os acompanhamentos dele continuam para os pacientes e precisam passar para outro profissional.`}
                aoMudar={recarregar}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
