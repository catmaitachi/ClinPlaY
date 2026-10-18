import { useState } from 'react';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO } from '../../../acompanhamentos/formato';
import { porAtencao } from '../../atencao';
import { combina } from '../../busca';
import { LinhaDePaciente, type PainelDaLinha } from '../../components/LinhaDePaciente/LinhaDePaciente';
import { useClinicaAberta } from '../../contexto';
import type { AcompanhamentoNaClinica } from '../../types';
import { useListaComTransicao } from '../../useListaComTransicao';
import styles from './TratamentosPage.module.css';

/**
 * A tela de abertura da clínica (decisão F12): os tratamentos do profissional, com
 * quem pede atenção no topo e a ação do momento na própria linha. Resolvida a
 * ação, a linha desce para o bloco certo, deslizando (View Transitions; na hora
 * com menos movimento), como o exercício feito no início da paciente.
 */
export function TratamentosPage() {
  const { painel, carregando, erro, recarregar, clinicaId } = useClinicaAberta();
  const [aberto, setAberto] = useState<{ id: string; painel: PainelDaLinha } | null>(null);
  const [busca, setBusca] = useState('');
  const lista = useListaComTransicao(painel?.meusAcompanhamentos ?? null, (a) => a.id);
  const hoje = hojeISO();

  if (carregando) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os tratamentos" />;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel || !lista) return null;

  const achados = lista.filter((a) => combina(busca, a.paciente.nome, a.titulo));
  const { atencao, demais, encerrados } = porAtencao(achados);

  function concluir() {
    setAberto(null);
    recarregar();
  }

  const linha = (a: AcompanhamentoNaClinica) => (
    <li key={a.id} style={{ viewTransitionName: `paciente-${a.id}` }}>
      <LinhaDePaciente
        a={a}
        clinicaId={clinicaId}
        hoje={hoje}
        aberto={aberto?.id === a.id ? aberto.painel : null}
        aoAbrir={(p) => setAberto(p ? { id: a.id, painel: p } : null)}
        aoConcluir={concluir}
      />
    </li>
  );

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <div className={styles.titulos}>
          <h1 className={styles.titulo}>Tratamentos</h1>
          {/* Com o bloco "Pedem sua atenção" na tela, ele mesmo conta; o resumo só fala quando não há ninguém. */}
          {atencao.length === 0 && lista.length > 0 && !busca && <p className={styles.resumo}>Ninguém pedindo atenção agora.</p>}
        </div>
        {lista.length > 0 && (
          <CampoDeBusca rotulo="Buscar tratamentos" placeholder="Paciente ou tratamento" valor={busca} aoMudar={setBusca} className={styles.busca} />
        )}
      </header>

      {lista.length > 0 && achados.length === 0 && <p className={styles.nadaAchado}>Nenhum tratamento com “{busca.trim()}”.</p>}

      {lista.length === 0 && (
        <div className={styles.vazio}>
          <p className={styles.vazioTitulo}>Nenhum tratamento seu nesta clínica ainda</p>
          <p className={styles.vazioTexto}>Quando você começar um acompanhamento aqui, o paciente aparece nesta lista, com o que ele fez em casa.</p>
        </div>
      )}

      {atencao.length > 0 && (
        <section className={styles.bloco} aria-labelledby="bloco-atencao">
          <h2 id="bloco-atencao" className={styles.subtitulo}>
            Pedem sua atenção
          </h2>
          <ul className={styles.lista}>{atencao.map(linha)}</ul>
        </section>
      )}

      {demais.length > 0 && (
        <section className={styles.bloco} aria-labelledby="bloco-andamento">
          <h2 id="bloco-andamento" className={styles.subtitulo}>
            Em andamento
          </h2>
          <ul className={styles.lista}>{demais.map(linha)}</ul>
        </section>
      )}

      {encerrados.length > 0 && (
        // Com busca, o encerrado achado já aparece aberto: senão ele ficaria escondido.
        <details className={styles.encerrados} open={busca ? true : undefined}>
          <summary className={styles.resumoEncerrados}>
            <Simbolo nome="expand_more" tamanho={1.2} className={styles.seta} />
            Encerrados <span className={styles.contagem}>{encerrados.length}</span>
          </summary>
          <ul className={styles.lista}>{encerrados.map(linha)}</ul>
        </details>
      )}
    </div>
  );
}
