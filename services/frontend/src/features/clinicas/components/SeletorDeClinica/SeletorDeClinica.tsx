import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useDivulgacao } from '../../../../hooks/useDivulgacao';
import { caminhoDaVisaoConsolidada } from '../../api';
import { iconeDoCargo } from '../../cargo';
import type { MinhaClinica } from '../../types';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { PortasDaClinica, type Porta } from '../PortasDaClinica/PortasDaClinica';
import styles from './SeletorDeClinica.module.css';

type Props = { atual: MinhaClinica | null; clinicas: MinhaClinica[] };

/** Quantas coisas pedem atenção numa clínica: o que o ponto e o número do seletor contam. */
const totalDeAtencao = (c: MinhaClinica) => c.atencao.feedbacksNaoVistos + c.atencao.solicitacoesPendentes + c.atencao.consultasPorMarcar;

/**
 * A clínica em que o profissional está, ao lado do retrato, e a troca entre elas
 * num clique (decisão F12). Enxuto de propósito: o nome no gatilho; na lista, o
 * ícone do cargo, o nome e quantas pendências há (ou a marca da aberta). O ponto
 * no gatilho avisa quando é OUTRA clínica que está chamando. Embaixo, as duas
 * portas para ter mais uma: criar a própria ou pedir para entrar numa. Acima delas, para
 * quem tem, a entrada das estatísticas de várias clínicas juntas (RF22).
 *
 * Trocar de clínica mantém a seção: quem está na agenda de uma vai para a agenda
 * da outra.
 */
export function SeletorDeClinica({ atual, clinicas }: Props) {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.clinica}`);
  const d = useDivulgacao();
  const [porta, setPorta] = useState<Porta | null>(null);
  const abrir = (qual: Porta) => {
    d.fechar();
    setPorta(qual);
  };
  const { pathname } = useLocation();
  const secao = atual ? (pathname.split(`/clinicas/${atual.id}/`)[1]?.split('/')[0] ?? 'tratamentos') : 'tratamentos';
  const destinoDaSecao = ['tratamentos', 'agenda', 'ao-vivo'].includes(secao) ? secao : 'tratamentos';
  const outrasChamando = clinicas.some((c) => c.id !== atual?.id && totalDeAtencao(c) > 0);
  // RF22: a visão das clínicas juntas, para quem é responsável por duas ou mais num plano com a marca.
  const visao = caminhoDaVisaoConsolidada(clinicas, atual?.id);

  return (
    <div className={styles.area} ref={d.areaRef}>
      <button type="button" className={styles.gatilho} onClick={d.alternar} {...d.gatilho}>
        <span className={styles.nome}>{atual?.nome ?? 'Suas clínicas'}</span>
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
        <ul ref={realce.ref} className={`${styles.lista} ${realce.classe}`}>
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
                  <span className={styles.icone} aria-hidden="true">
                    <Simbolo nome={iconeDoCargo(c.cargo)} tamanho={1.05} />
                  </span>
                  <span className={styles.nome}>{c.nome}</span>
                  {eAtual ? (
                    <Simbolo nome="check" tamanho={1.15} className={styles.marcada} />
                  ) : (
                    pendente > 0 && (
                      <span className={styles.contagem}>
                        {pendente}
                        <span className="sr-only"> pendências</span>
                      </span>
                    )
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {visao && (
          <div className={styles.novas}>
            <Link to={visao} className={styles.acao} onClick={d.fechar}>
              <Simbolo nome="monitoring" tamanho={1.15} />
              Todas as clínicas juntas
            </Link>
          </div>
        )}

        <div className={styles.novas}>
          <button type="button" className={styles.acao} onClick={() => abrir('criar')}>
            <Simbolo nome="add" tamanho={1.15} />
            Criar uma clínica
          </button>
          <button type="button" className={styles.acao} onClick={() => abrir('entrar')}>
            <Simbolo nome="search" tamanho={1.15} />
            Entrar em uma clínica
          </button>
        </div>
      </div>
      <PortasDaClinica porta={porta} aoFechar={() => setPorta(null)} />
    </div>
  );
}
