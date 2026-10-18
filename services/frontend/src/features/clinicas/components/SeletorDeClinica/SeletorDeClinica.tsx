import { Link, useLocation } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useDivulgacao } from '../../../../hooks/useDivulgacao';
import { iconeDoCargo, rotuloDoCargo } from '../../cargo';
import type { MinhaClinica } from '../../types';
import styles from './SeletorDeClinica.module.css';

type Props = { atual: MinhaClinica | null; clinicas: MinhaClinica[] };

/** Quantas coisas pedem atenção numa clínica: o que o ponto e o número do seletor contam. */
const totalDeAtencao = (c: MinhaClinica) => c.atencao.feedbacksNaoVistos + c.atencao.solicitacoesPendentes + c.atencao.consultasPorMarcar;

function resumo(c: MinhaClinica): string {
  const partes: string[] = [];
  const { feedbacksNaoVistos: f, solicitacoesPendentes: s, consultasPorMarcar: m } = c.atencao;
  if (f) partes.push(f === 1 ? '1 feedback' : `${f} feedbacks`);
  if (s) partes.push(s === 1 ? '1 pedido' : `${s} pedidos`);
  if (m) partes.push(m === 1 ? '1 consulta por marcar' : `${m} consultas por marcar`);
  return partes.length ? partes.join(', ') : 'Nada pendente';
}

/**
 * A clínica em que o profissional está, ao lado do retrato, e a troca entre elas
 * num clique (decisão F12). Cada clínica diz o que pede atenção ali; o ponto no
 * gatilho avisa quando é OUTRA clínica que está chamando, porque a aberta já
 * mostra o dela na tela. Embaixo, as duas portas para ter mais uma: criar a
 * própria ou pedir para entrar numa.
 *
 * Trocar de clínica mantém a seção: quem está na agenda de uma vai para a agenda
 * da outra.
 */
export function SeletorDeClinica({ atual, clinicas }: Props) {
  const d = useDivulgacao();
  const { pathname } = useLocation();
  const secao = atual ? (pathname.split(`/clinicas/${atual.id}/`)[1]?.split('/')[0] ?? 'pacientes') : 'pacientes';
  const destinoDaSecao = ['pacientes', 'agenda', 'ao-vivo'].includes(secao) ? secao : 'pacientes';
  const outrasChamando = clinicas.some((c) => c.id !== atual?.id && totalDeAtencao(c) > 0);

  return (
    <div className={styles.area} ref={d.areaRef}>
      <button type="button" className={styles.gatilho} onClick={d.alternar} {...d.gatilho}>
        <span className={styles.icone} data-responsavel={atual?.cargo.responsavel || undefined} aria-hidden="true">
          <Simbolo nome={atual ? iconeDoCargo(atual.cargo) : 'domain'} tamanho={1.05} />
        </span>
        <span className={styles.texto}>
          <span className={styles.nome}>{atual?.nome ?? 'Clínica'}</span>
          {atual && <span className={styles.cargo}>{rotuloDoCargo(atual.cargo)}</span>}
        </span>
        {outrasChamando && (
          <span className={styles.ponto}>
            <span className="sr-only">, outra clínica pede atenção</span>
          </span>
        )}
        <Simbolo nome="unfold_more" tamanho={1.15} className={styles.seta} />
        <span className="sr-only">. Trocar de clínica</span>
      </button>

      <div className={styles.painel} {...d.painel}>
        <p className={styles.titulo}>Suas clínicas</p>
        <ul className={styles.lista}>
          {clinicas.map((c) => {
            const eAtual = c.id === atual?.id;
            const pendente = totalDeAtencao(c);
            return (
              <li key={c.id}>
                <Link
                  to={`/clinicas/${c.id}/${destinoDaSecao}`}
                  className={styles.clinica}
                  aria-current={eAtual ? 'page' : undefined}
                  onClick={d.fechar}
                >
                  <span className={styles.icone} data-responsavel={c.cargo.responsavel || undefined} aria-hidden="true">
                    <Simbolo nome={iconeDoCargo(c.cargo)} tamanho={1.05} />
                  </span>
                  <span className={styles.texto}>
                    <span className={styles.nome}>{c.nome}</span>
                    <span className={styles.cargo}>
                      {rotuloDoCargo(c.cargo)} · {resumo(c)}
                    </span>
                  </span>
                  {eAtual ? (
                    <Simbolo nome="check" tamanho={1.15} className={styles.marcada} />
                  ) : (
                    pendente > 0 && (
                      <span className={styles.contagem} aria-hidden="true">
                        {pendente}
                      </span>
                    )
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.novas}>
          <Link to="/clinicas/nova" className={styles.acao} onClick={d.fechar}>
            <Simbolo nome="add" tamanho={1.15} />
            Criar uma clínica
          </Link>
          <Link to="/clinicas/procurar" className={styles.acao} onClick={d.fechar}>
            <Simbolo nome="search" tamanho={1.15} />
            Entrar em uma clínica
          </Link>
        </div>
      </div>
    </div>
  );
}
