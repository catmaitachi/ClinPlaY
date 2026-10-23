import { Link, useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { Bento, Celula } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAbertaSeHouver } from '../../../clinicas/contexto';
import { tempoDesde } from '../../../clinicas/tempo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoAcompanhamento, mensagemDeErro } from '../../api';
import { AteAConsulta } from '../../components/AteAConsulta/AteAConsulta';
import { CabecaDoTratamento } from '../../components/CabecaDoTratamento/CabecaDoTratamento';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { ListaDeExecucoes } from '../../components/ListaDeExecucoes/ListaDeExecucoes';
import { CelulaDoConvite } from '../../../convites/components/CelulaDoConvite/CelulaDoConvite';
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
  resumoParaOPaciente,
  SITUACAO_DO_TRATAMENTO,
} from '../../formato';
import type { AcompanhamentoDto, PrescricaoDto } from '../../types';
import styles from './AcompanhamentoPage.module.css';
import { VistaDoProfissional } from './VistaDoProfissional';

/**
 * Um acompanhamento, em bento. A mesma tela para os dois lados, com o que cada um precisa:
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
  const esperandoEntrar = a?.situacao === 'AGUARDANDO_PACIENTE';
  // A foto e o cadastro do paciente vêm do painel aberto: o acompanhamento só traz o nome.
  const painel = clinicaAberta?.painel;
  const naLista = a && [...(painel?.meusAcompanhamentos ?? []), ...(painel?.acompanhamentosDaEquipe ?? [])].find((x) => x.id === a.id);
  const cadastro = a?.pacienteVinculoId ? painel?.pacientes?.find((p) => p.vinculoId === a.pacienteVinculoId) : undefined;

  /** Mudou o acompanhamento (nome, prescrição, fim, feedback visto): relê ele e, dentro do painel, a lista da clínica. */
  function mudou() {
    consulta.recarregar();
    clinicaAberta?.recarregar();
  }

  if (ehPaciente) {
    const situacao = a && SITUACAO_DO_TRATAMENTO[a.situacao];
    return (
      <div className={styles.pagina} data-paciente>
        {/* A faixa verde do paciente no lugar da cabeça: o nome do tratamento e quem cuida dele. */}
        <FaixaVerde className={styles.faixa}>
          <ButtonLink to="/tratamentos" variant="link" inline className={styles.voltar}>
            <ArrowLeftIcon size={18} aria-hidden="true" />
            Tratamentos
          </ButtonLink>
          {a && (
            <>
              <h1 className={styles.tituloClaro}>{a.titulo}</h1>
              {situacao && <span className={styles.situacaoClara}>{situacao}</span>}
              <p className={styles.quemClaro}>
                <span>
                  <Simbolo nome="domain" tamanho={1.25} />
                  {a.clinica.nome}
                </span>
                <span>
                  <Simbolo nome="person" tamanho={1.25} />
                  {a.profissional.nome}
                </span>
              </p>
            </>
          )}
        </FaixaVerde>

        <div className={styles.corpo}>
          {consulta.carregando && !a && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
          {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
          {a?.situacao === 'RECUSADO' && (
            <Callout tom="info">Você recusou esta proposta. Para começar depois, fale com quem a propôs.</Callout>
          )}
          {a && (
            /* A paciente lê numa coluna só: as células em pilha, na ordem do que ela faz. */
            <Bento>
              {a.preco !== null && (
                <Celula area="pagamento" material="solta">
                  <PagamentoDoPaciente a={a} aoMudar={mudou} />
                </Celula>
              )}
              {a.situacao === 'ATIVO' && (
                <Celula area="consulta">
                  <AteAConsulta a={a} hoje={hoje} comAdesao />
                </Celula>
              )}
              <VistaDaPaciente a={a} hoje={hoje} />
            </Bento>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pagina} data-profissional>
      <ButtonLink to={a ? `/clinicas/${a.clinica.id}/tratamentos` : '/dashboard'} variant="link" inline className={styles.voltar}>
        <ArrowLeftIcon size={16} aria-hidden="true" />
        {a ? 'Acompanhamentos' : 'Início'}
      </ButtonLink>

      {consulta.carregando && !a && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {a && (
        <>
          <CabecaDoTratamento
            a={a}
            aoMudar={mudou}
            paciente={{
              nome: a.paciente.nome,
              retrato: <RetratoDoPaciente nome={a.paciente.nome} avatar={naLista?.paciente.avatar ?? cadastro?.avatar ?? null} />,
              // O cadastro só vem com a permissão de pacientes: sem ela, não há ficha para abrir.
              detalhe: cadastro && (
                <p className={styles.quem}>
                  <span>
                    <Simbolo nome="event_available" tamanho={1.05} />
                    Paciente há {tempoDesde(cadastro.desde, new Date())}
                  </span>
                  <Link to={`/clinicas/${a.clinica.id}/pacientes/${cadastro.vinculoId}`} className={styles.ficha}>
                    Ficha do paciente
                  </Link>
                </p>
              ),
            }}
          />

          <Bento className={a.preco !== null || esperandoEntrar ? styles.areasComPagamento : styles.areas}>
              {/* Criado para quem não tem conta (ACO-L1): o convite vem antes de tudo, porque é
                  dele que o começo depende. O preço, se houver, é dito ali mesmo. */}
              {esperandoEntrar && a.pacienteVinculoId && (
                <Celula area="pagamento" material="solta">
                  <CelulaDoConvite
                    clinicaId={a.clinica.id}
                    vinculoId={a.pacienteVinculoId}
                    convite={a.convite}
                    titulo={`Esperando ${primeiroNome(a.paciente.nome)} entrar`}
                    frase={
                      a.preco !== null
                        ? 'Os exercícios já estão prontos. Com a conta criada pelo link, falta só pagar para começar.'
                        : 'Os exercícios já estão prontos e liberam no dia em que a conta for criada pelo link.'
                    }
                    aoMudar={mudou}
                  />
                </Celula>
              )}
              {a.preco !== null && !esperandoEntrar && (
                <Celula area="pagamento" material="solta">
                  <PagamentoNoPainel a={a} responsavel={clinicaAberta?.painel?.clinica.cargo.responsavel ?? false} aoMudar={mudou} />
                </Celula>
              )}
              <VistaDoProfissional a={a} hoje={hoje} aoMudar={mudou} />
            </Bento>
        </>
      )}
    </div>
  );
}

/** Antes de começar, o exercício diz o que falta: o paciente entrar, ou o pagamento. */
const ESPERA: Partial<Record<AcompanhamentoDto['situacao'], string>> = {
  AGUARDANDO_PACIENTE: 'Libera quando ele entrar',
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
      {/* Solta: cada exercício já é o próprio cartão (e o liberado é relevo, que só lê
          sobre `--cp-bg`); numa célula em volta, seria caixa dentro de caixa. */}
      <Celula area="exercicios" id="exercicios" icone="physical_therapy" titulo="Exercícios" material="solta">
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
                  {p.posicao && (
                    <span>
                      <Simbolo nome={p.posicao.icone} tamanho={1.05} />
                      {p.posicao.nome}
                    </span>
                  )}
                  <span>
                    <Simbolo nome="sports_esports" tamanho={1.05} />
                    {metadadosDe(p.minijogo)?.nome}
                  </span>
                  <span>{resumoParaOPaciente(p.config)}</span>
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
      </Celula>

      <Celula area="historico" id="historico" icone="history" titulo="Histórico">
        <ListaDeExecucoes execucoes={a.execucoes} />
      </Celula>
    </>
  );
}

/** "Paula Teixeira" vira "Paula": o título da espera fala como gente. */
function primeiroNome(nome: string) {
  return nome.trim().split(/\s+/)[0];
}
