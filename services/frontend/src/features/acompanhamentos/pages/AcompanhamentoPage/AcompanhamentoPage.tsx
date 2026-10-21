import { Link, useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { useClinicaAbertaSeHouver } from '../../../clinicas/contexto';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoAcompanhamento, mensagemDeErro } from '../../api';
import { AteAConsulta } from '../../components/AteAConsulta/AteAConsulta';
import { CabecaDoTratamento } from '../../components/CabecaDoTratamento/CabecaDoTratamento';
import { ListaDeExecucoes } from '../../components/ListaDeExecucoes/ListaDeExecucoes';
import { RespostaDaProposta } from '../../components/RespostaDaProposta/RespostaDaProposta';
import { PagamentoDoPaciente } from '../../../pagamentos/components/PagamentoDoPaciente/PagamentoDoPaciente';
import { PagamentoNoPainel } from '../../../pagamentos/components/PagamentoNoPainel/PagamentoNoPainel';
import { caminhoDaExecucao } from '../../rotas';
import {
  dataCurta,
  duracaoAproximada,
  ehUltimoDia,
  hojeISO,
  intervaloPorExtenso,
  quandoLibera,
  resumoDaConfig,
} from '../../formato';
import type { AcompanhamentoDto, PrescricaoDto } from '../../types';
import styles from './AcompanhamentoPage.module.css';
import { VistaDoProfissional } from './VistaDoProfissional';

/**
 * Um acompanhamento. A mesma tela para os dois lados, com o que cada um precisa:
 * a paciente vê os exercícios, o estado de cada um e o histórico (ACO-11,
 * ACO-12); o profissional vê adesão e dificuldade por semana e as execuções, com
 * a marca do que ainda não viu (ENG-03, ACO-08). O que cada um pode ver é o
 * servidor que decide.
 */
export function AcompanhamentoPage() {
  const { acompanhamentoId = '' } = useParams();
  const { usuario } = useAuth();
  const consulta = useConsulta<AcompanhamentoDto>(caminhoDoAcompanhamento(acompanhamentoId), mensagemDeErro);
  const clinicaAberta = useClinicaAbertaSeHouver();
  const ehPaciente = usuario?.papel === 'PACIENTE';
  const a = useUltimoValor(consulta.dados);
  const hoje = hojeISO();

  /** Mudou o acompanhamento (nome, prescrição, fim, feedback visto): relê ele e, dentro do painel, a lista da clínica. */
  function mudou() {
    consulta.recarregar();
    clinicaAberta?.recarregar();
  }

  return (
    <div className={styles.pagina} data-profissional={!ehPaciente || undefined}>
      <ButtonLink
        to={ehPaciente || !a ? '/dashboard' : `/clinicas/${a.clinica.id}/tratamentos`}
        variant="link"
        inline
        className={styles.voltar}
      >
        <ArrowLeftIcon size={16} aria-hidden="true" />
        {ehPaciente || !a ? 'Início' : 'Acompanhamentos'}
      </ButtonLink>

      {consulta.carregando && !a && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {a && (
        <>
          <CabecaDoTratamento
            a={a}
            aoMudar={mudou}
            quem={
              <p className={styles.quem}>
                {/* No painel, a clínica é a que está aberta: dizer de novo só pesa. */}
                {ehPaciente && (
                  <span>
                    <Simbolo nome="domain" tamanho={1.05} />
                    {a.clinica.nome}
                  </span>
                )}
                <span>
                  <Simbolo nome="person" tamanho={1.05} />
                  {ehPaciente ? a.profissional.nome : a.paciente.nome}
                </span>
              </p>
            }
          />

          {ehPaciente && a.situacao === 'PROPOSTO' && <RespostaDaProposta a={a} aoMudar={mudou} />}
          {ehPaciente && a.situacao === 'RECUSADO' && (
            <Callout tom="info">Você recusou esta proposta. Para começar depois, fale com quem a propôs.</Callout>
          )}
          {ehPaciente && a.preco !== null && a.situacao !== 'PROPOSTO' && <PagamentoDoPaciente a={a} aoMudar={mudou} />}
          {!ehPaciente && a.preco !== null && (
            <PagamentoNoPainel a={a} responsavel={clinicaAberta?.painel?.clinica.cargo.responsavel ?? false} aoMudar={mudou} />
          )}

          {ehPaciente && a.situacao === 'ATIVO' && (
            <section className={styles.bloco}>
              <AteAConsulta a={a} hoje={hoje} />
            </section>
          )}

          {ehPaciente ? <VistaDaPaciente a={a} hoje={hoje} /> : <VistaDoProfissional a={a} hoje={hoje} aoMudar={mudou} />}
        </>
      )}
    </div>
  );
}

/** Antes de começar, o exercício diz o que falta: o aceite, ou o pagamento. */
const ESPERA: Partial<Record<AcompanhamentoDto['situacao'], string>> = {
  PROPOSTO: 'Libera ao começar',
  AGUARDANDO_PAGAMENTO: 'Libera ao pagar',
};

function EstadoDaPrescricao({ p: prescricao, hoje, situacao }: { p: PrescricaoDto; hoje: string; situacao: AcompanhamentoDto['situacao'] }) {
  const p = { ...prescricao, prazoAte: prescricao.estado.prazoAte };
  const espera = ESPERA[situacao];
  if (espera) {
    return (
      <span className={styles.estado} data-tom="bloqueado">
        <Simbolo nome="lock" tamanho={0.95} />
        {espera}
      </span>
    );
  }
  if (p.estado.feedbackPendente) return <span className={styles.estado} data-tom="atencao">Conte como foi</span>;
  if (p.estado.disponivel) {
    return (
      <span className={styles.estado} data-tom={ehUltimoDia(p, hoje) ? 'ultimo' : 'livre'}>
        {ehUltimoDia(p, hoje) && <Simbolo nome="schedule" tamanho={0.95} />}
        {ehUltimoDia(p, hoje) ? 'Último dia' : p.intervaloDias === 1 ? 'Liberado hoje' : `Liberado até ${dataCurta(p.estado.prazoAte)}`}
      </span>
    );
  }
  return (
    <span className={styles.estado} data-tom="bloqueado">
      <Simbolo nome="lock" tamanho={0.95} />
      Libera {p.estado.proximaLiberacao ? quandoLibera(p.estado.proximaLiberacao, hoje) : 'depois'}
    </span>
  );
}

function VistaDaPaciente({ a, hoje }: { a: AcompanhamentoDto; hoje: string }) {
  return (
    <>
      <section className={styles.secao} aria-labelledby="exercicios">
        <h2 id="exercicios" className={styles.subtitulo}>
          Exercícios
        </h2>
        <ul className={styles.prescricoes}>
          {a.prescricoes.map((p) => {
            const conteudo = (
              <>
                <span className={styles.prescricaoCabeca}>
                  <span className={styles.prescricaoNome}>{p.exercicio.nome}</span>
                  <EstadoDaPrescricao p={p} hoje={hoje} situacao={a.situacao} />
                </span>
                {p.objetivo && <span className={styles.objetivo}>{p.objetivo}</span>}
                <span className={styles.detalhes}>
                  <span>
                    <Simbolo nome="sports_esports" tamanho={1.05} />
                    {metadadosDe(p.minijogo)?.nome}
                  </span>
                  <span>{resumoDaConfig(p.config)}</span>
                  <span>{intervaloPorExtenso(p.intervaloDias)}</span>
                  <span>{duracaoAproximada(p.config)}</span>
                </span>
              </>
            );
            const clicavel = p.estado.disponivel || p.estado.feedbackPendente;
            return (
              <li key={p.id}>
                {clicavel ? (
                  <Link to={caminhoDaExecucao(a.id, p.id)} className={styles.prescricao} data-clicavel>
                    {conteudo}
                    <Simbolo nome="chevron_right" className={styles.seta} />
                  </Link>
                ) : (
                  <div className={styles.prescricao}>{conteudo}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.secao} aria-labelledby="historico">
        <h2 id="historico" className={styles.subtitulo}>
          Histórico
        </h2>
        <ListaDeExecucoes execucoes={a.execucoes} />
      </section>
    </>
  );
}
