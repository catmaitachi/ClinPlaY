import { Link, useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraProgresso } from '../../components/BarraProgresso/BarraProgresso';
import { MiniaturaVideo } from '../../components/MiniaturaVideo/MiniaturaVideo';
import { Pessoa } from '../../components/Pessoa/Pessoa';
import { CAMPOS_CONFIG } from '../../constants';
import { formatarReais } from '../../formato';
import { useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { ExercicioPrescrito, MeuTratamento } from '../../types';
import styles from '../../clinica.module.css';
import paciente from '../../paciente.module.css';

const data = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');
const segundos = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/**
 * Um tratamento do paciente (RF07): o acompanhamento (quem conduz, desde quando, retorno,
 * progressão e sequência) e os exercícios prescritos, cada um com a configuração DESTE
 * tratamento, as instruções, o vídeo e a observação do fisioterapeuta.
 *
 * Só leitura: executar o exercício com o minijogo é outra entrega. O servidor só devolve
 * tratamento do vínculo de quem pede; id de outra pessoa responde como inexistente.
 */
export function MeuTratamentoPage() {
  const { tratamentoId = '' } = useParams();
  const { minha } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;
  const consulta = useClinicaConsulta<MeuTratamento>(
    minha.vinculo === 'PACIENTE' ? `/api${base}/meus-tratamentos/${tratamentoId}` : null);
  const voltar = <ButtonLink inline variant="secondary" to={`${base}/meus-tratamentos`}>Voltar aos meus tratamentos</ButtonLink>;

  if (minha.vinculo !== 'PACIENTE') {
    return <div className={styles.pilha}><Callout tom="info">Esta área é dos pacientes.</Callout>{voltar}</div>;
  }
  if (consulta.erro) {
    return <div className={styles.pilha}><Callout tom="erro" role="alert">{consulta.erro}</Callout>{voltar}</div>;
  }
  if (!consulta.dados) return <p role="status">Carregando tratamento…</p>;

  const t = consulta.dados;
  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <p className={styles.trilha}><Link to={`${base}/meus-tratamentos`}>Meus tratamentos</Link></p>
          <h2>Seu tratamento</h2>
        </div>
        <span className={styles.situacao}>{t.finalizado ? 'Finalizado' : 'Em andamento'}</span>
      </header>

      <section className={styles.secao} aria-labelledby="titulo-acompanhamento">
        <h3 className={paciente.tituloSecao} id="titulo-acompanhamento"><Simbolo nome="clinical_notes" /> Acompanhamento</h3>
        <Pessoa nome={t.profissional.nome} detalhe={t.profissional.especialidade} avatar={t.profissional.avatar} />
        {t.descricao && <p className={paciente.texto}>{t.descricao}</p>}
        <BarraProgresso valor={t.progressao} rotulo="Progresso" />
        <dl className={styles.resumo}>
          <div><dt>Início</dt><dd>{data(t.inicio)}</dd></div>
          <div><dt>Retorno</dt><dd>{t.dataRetorno ? data(t.dataRetorno) : 'Sem retorno marcado'}</dd></div>
          <div><dt>Sequência</dt><dd>{t.sequencia === 1 ? '1 dia' : `${t.sequencia} dias`}</dd></div>
          <div><dt>Última atividade</dt><dd>{t.ultimaAcao ? data(t.ultimaAcao) : 'Nenhuma ainda'}</dd></div>
          {t.valor != null && <div><dt>Valor</dt><dd>{formatarReais(t.valor)}</dd></div>}
        </dl>
      </section>

      <section className={styles.secao} aria-labelledby="titulo-exercicios">
        <h3 className={paciente.tituloSecao} id="titulo-exercicios">
          <Simbolo nome="physical_therapy" /> Exercícios ({t.exercicios.length})
        </h3>
        {t.exercicios.length === 0 ? <p className={styles.vazio}>Nenhum exercício prescrito ainda.</p> : (
          <ul className={paciente.exercicios}>
            {t.exercicios.map((e) => <Exercicio key={e.id} exercicio={e} />)}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Um exercício prescrito. Tempo zerado não aparece: zero ali quer dizer "não se aplica". */
function Exercicio({ exercicio: e }: { exercicio: ExercicioPrescrito }) {
  const campos = CAMPOS_CONFIG.filter((c) => !c.tempo || e.configuracao[c.chave] > 0);
  return (
    <li className={paciente.exercicio}>
      <MiniaturaVideo url={e.urlVideo} titulo={e.nome} />
      <div className={paciente.corpo}>
        <h4 className={styles.cartaoTitulo}>{e.nome}</h4>
        {e.jogo && <p className={paciente.jogo}><Simbolo nome="sports_esports" /> {e.jogo.nome} · {e.jogo.movimento}</p>}
        <dl className={styles.resumo}>
          {campos.map((c) => (
            <div key={c.chave}>
              <dt>{c.rotulo.replace(' (s)', '')}</dt>
              <dd>{c.tempo ? `${segundos.format(e.configuracao[c.chave])} s` : e.configuracao[c.chave]}</dd>
            </div>
          ))}
        </dl>
        {e.instrucoes && <p className={paciente.texto}>{e.instrucoes}</p>}
        {e.observacao && <Callout tom="info">{e.observacao}</Callout>}
        {e.urlVideo && (
          <a className={styles.link} href={e.urlVideo} target="_blank" rel="noopener noreferrer">
            Assistir ao vídeo<span className="sr-only"> de {e.nome} (abre em outra aba)</span>
          </a>
        )}
      </div>
    </li>
  );
}
