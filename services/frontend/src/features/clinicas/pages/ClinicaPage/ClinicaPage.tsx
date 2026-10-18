import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { dataCurta, hojeISO, quandoEhAConsulta } from '../../../acompanhamentos/formato';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoPainel, mensagemDeErro } from '../../api';
import { NOME_DA_PERMISSAO, NOME_DA_SECAO, rotuloDoCargo, secoesDoCargo, type SecaoDaClinica } from '../../cargo';
import { AlternarModoSeguro } from '../../components/AlternarModoSeguro/AlternarModoSeguro';
import { LinhaDeAcompanhamento } from '../../components/LinhaDeAcompanhamento/LinhaDeAcompanhamento';
import type { PainelDaClinica } from '../../types';
import styles from './ClinicaPage.module.css';

/**
 * Uma clínica, do lado do profissional. Os acompanhamentos dele ali sempre; as
 * outras seções (solicitações, equipe, exercícios, agenda, histórico) só quando
 * o cargo as libera, e quem decide é o servidor: o painel chega só com o que ele
 * pode ver. Nesta entrega, as seções de gestão são de leitura.
 */
export function ClinicaPage() {
  const { clinicaId = '' } = useParams();
  const painel = useConsulta<PainelDaClinica>(caminhoDoPainel(clinicaId), mensagemDeErro);
  const [secao, setSecao] = useState<SecaoDaClinica>('acompanhamentos');
  const p = useUltimoValor(painel.dados);
  const hoje = hojeISO();
  const secoes = p ? secoesDoCargo(p) : [];
  const atual = secoes.includes(secao) ? secao : 'acompanhamentos';

  return (
    <main className={styles.pagina}>
      <ButtonLink to="/dashboard" variant="link" inline className={styles.voltar}>
        <ArrowLeftIcon size={16} aria-hidden="true" />
        Início
      </ButtonLink>

      {painel.carregando && !p && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {painel.erro && <Callout tom="erro">{painel.erro}</Callout>}

      {p && (
        <>
          <header className={styles.cabeca}>
            <div className={styles.identidade}>
              <h1 className={styles.titulo}>{p.clinica.nome}</h1>
              <p className={styles.local}>
                <span>{p.clinica.especialidade}</span>
                <span className={styles.par}>
                  <span aria-hidden="true" className={styles.ponto} />
                  {p.clinica.cidade}, {p.clinica.uf}
                </span>
              </p>
              <p className={styles.cargo}>
                <span className={styles.selo} data-responsavel={p.clinica.cargo.responsavel || undefined}>
                  <Simbolo
                    nome={p.clinica.cargo.responsavel ? 'workspace_premium' : p.clinica.cargo.permissoes.length ? 'key' : 'person'}
                    tamanho={1}
                  />
                  Seu cargo: {rotuloDoCargo(p.clinica.cargo)}
                </span>
                {!p.clinica.cargo.responsavel && p.clinica.cargo.permissoes.length === 0 && (
                  <span className={styles.explica}>Você cuida dos seus acompanhamentos e da sua agenda.</span>
                )}
              </p>
            </div>
            <AlternarModoSeguro aoMudar={painel.recarregar} />
          </header>

          {secoes.length > 1 && (
            <Segmentado
              legenda="Mostrar"
              legendaOculta
              valor={atual}
              opcoes={secoes.map((s) => ({ value: s, label: NOME_DA_SECAO[s] }))}
              onMudar={setSecao}
            />
          )}

          {atual === 'acompanhamentos' && (
            <section className={styles.secao} aria-label="Seus acompanhamentos">
              {p.meusAcompanhamentos.length === 0 ? (
                <p className={styles.vazio}>Nenhum acompanhamento seu nesta clínica.</p>
              ) : (
                <ul className={styles.lista}>
                  {p.meusAcompanhamentos.map((a) => (
                    <li key={a.id}>
                      <LinhaDeAcompanhamento a={a} hoje={hoje} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {atual === 'solicitacoes' && p.solicitacoes && (
            <section className={styles.secao} aria-label="Solicitações de vínculo">
              {p.solicitacoes.length === 0 ? (
                <p className={styles.vazio}>Nenhuma solicitação esperando resposta.</p>
              ) : (
                <ul className={styles.tabela}>
                  {p.solicitacoes.map((s) => (
                    <li key={s.id} className={styles.registro}>
                      <Simbolo nome="how_to_reg" tamanho={1.15} className={styles.icone} />
                      <span className={styles.principal}>{s.nome}</span>
                      <span className={styles.secundario}>{s.tipo === 'PACIENTE' ? 'Paciente' : 'Profissional'}</span>
                      <span className={styles.secundario}>{dataCurta(s.em)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {atual === 'equipe' && p.equipe && (
            <section className={styles.secao} aria-label="Equipe">
              <ul className={styles.tabela}>
                {p.equipe.map((m) => (
                  <li key={m.id} className={styles.registro}>
                    <Simbolo nome={m.cargo.responsavel ? 'workspace_premium' : 'person'} tamanho={1.15} className={styles.icone} />
                    <span className={styles.principal}>{m.nome}</span>
                    <span className={styles.permissoes}>
                      {m.cargo.responsavel ? (
                        <span className={styles.chip}>Responsável</span>
                      ) : m.cargo.permissoes.length === 0 ? (
                        <span className={styles.secundario}>Sem permissões de gestão</span>
                      ) : (
                        m.cargo.permissoes.map((perm) => (
                          <span key={perm} className={styles.chip}>
                            {NOME_DA_PERMISSAO[perm]}
                          </span>
                        ))
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {atual === 'exercicios' && p.exercicios && (
            <section className={styles.secao} aria-label="Biblioteca de exercícios">
              <ul className={styles.tabela}>
                {p.exercicios.map((e) => (
                  <li key={e.id} className={styles.registro}>
                    <Simbolo nome="sports_esports" tamanho={1.15} className={styles.icone} />
                    <span className={styles.principal}>{e.nome}</span>
                    <span className={styles.secundario}>{metadadosDe(e.minijogo)?.nome}</span>
                    <span className={styles.secundario}>
                      {e.prescricoesAtivas === 1 ? '1 prescrição ativa' : `${e.prescricoesAtivas} prescrições ativas`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {atual === 'agenda' && p.agendaDaEquipe && (
            <section className={styles.secao} aria-label="Agenda da equipe">
              <ul className={styles.tabela}>
                {p.agendaDaEquipe.map((c) => (
                  <li key={c.id} className={styles.registro}>
                    <Simbolo nome="calendar_month" tamanho={1.15} className={styles.icone} />
                    <span className={styles.principal}>{quandoEhAConsulta(c.quando, hoje)}</span>
                    <span className={styles.secundario}>{c.paciente}</span>
                    <span className={styles.secundario}>com {c.profissional}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {atual === 'historico' && p.historico && (
            <section className={styles.secao} aria-label="Histórico da clínica">
              <ol className={styles.tabela}>
                {p.historico.map((h) => (
                  <li key={h.id} className={styles.registro}>
                    <Simbolo nome="history" tamanho={1.15} className={styles.icone} />
                    <span className={styles.principal}>
                      <strong>{h.quem}</strong> {h.descricao}
                    </span>
                    <span className={styles.secundario}>{dataCurta(h.quando)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </main>
  );
}
