import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO } from '../../../acompanhamentos/formato';
import { porAtencao } from '../../atencao';
import { LinhaDePaciente, type PainelDaLinha } from '../../components/LinhaDePaciente/LinhaDePaciente';
import { useClinicaAberta } from '../../contexto';
import type { AcompanhamentoNaClinica } from '../../types';
import { useListaComTransicao } from '../../useListaComTransicao';
import styles from './PacientesPage.module.css';

/**
 * A tela de abertura da clínica (decisão F12): os pacientes do profissional, com
 * quem pede atenção no topo e a ação do momento na própria linha. Resolvida a
 * ação, a linha desce para o bloco certo, deslizando (View Transitions; na hora
 * com menos movimento), como o exercício feito no início da paciente.
 */
export function PacientesPage() {
  const { painel, carregando, erro, recarregar, clinicaId } = useClinicaAberta();
  const [aberto, setAberto] = useState<{ id: string; painel: PainelDaLinha } | null>(null);
  const lista = useListaComTransicao(painel?.meusAcompanhamentos ?? null, (a) => a.id);
  const hoje = hojeISO();

  if (carregando) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os pacientes" />;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel || !lista) return null;

  const { atencao, demais, encerrados } = porAtencao(lista);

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
        <h1 className={styles.titulo}>Pacientes</h1>
        <p className={styles.resumo}>
          {atencao.length === 0
            ? 'Ninguém pedindo atenção agora.'
            : atencao.length === 1
              ? '1 pede sua atenção.'
              : `${atencao.length} pedem sua atenção.`}
        </p>
      </header>

      {lista.length === 0 && (
        <div className={styles.vazio}>
          <p className={styles.vazioTitulo}>Nenhum paciente seu nesta clínica ainda</p>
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
        <details className={styles.encerrados}>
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
