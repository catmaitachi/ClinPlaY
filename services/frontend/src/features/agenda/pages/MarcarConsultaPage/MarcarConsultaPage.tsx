import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { hojeISO } from '../../../acompanhamentos/formato';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { CAMINHO_PARA_MARCAR, caminhoDosLivres, marcarMinhaConsulta } from '../../api';
import { CalendarioDeLivres } from '../../components/CalendarioDeLivres/CalendarioDeLivres';
import { ConsultaMarcada } from '../../components/ConsultaMarcada/ConsultaMarcada';
import { HorariosDoDia } from '../../components/HorariosDoDia/HorariosDoDia';
import { duracaoTexto } from '../../horarios';
import { livresPorDia } from '../../livres';
import { diaPorExtenso, quando as quandoCurto } from '../../quando';
import type { HorarioLivre, MinhaConsulta, TratamentoParaMarcar } from '../../types';
import styles from './MarcarConsultaPage.module.css';

type Mes = { ano: number; mes: number };
const mesDe = (iso: string): Mes => ({ ano: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)) - 1 });
const ordem = ({ ano, mes }: Mes) => ano * 12 + mes;

/**
 * O paciente marca a consulta (RF30, `spec/modulos/agenda.md`, AGE-L7): escolhe o
 * tratamento (e com ele quem atende e onde), o dia num calendário que só acende o que
 * tem horário livre, o horário, confere o resumo e marca. A disponibilidade é do
 * servidor: as faixas de atendimento do profissional menos o que já está ocupado.
 *
 * Uma coluna, mobile primeiro, como as outras telas do paciente: a faixa verde com o
 * título e, cruzando a onda, um cartão por pergunta, na ordem em que a pessoa responde.
 * O cartão seguinte só aparece quando o anterior foi respondido, e a tecla de marcar
 * fica no último, depois do resumo: marcar é o segundo ato, e não o clique no horário.
 *
 * Tudo o que depende de outra escolha é DERIVADO no render (o tratamento de um só, o mês
 * do primeiro dia livre, o dia que deixou de ter horário depois de uma releitura), em vez
 * de acertado por efeito: o estado guarda só o que a pessoa escolheu.
 */
export function MarcarConsultaPage() {
  const hoje = hojeISO();
  const tratamentos = useConsulta<TratamentoParaMarcar[]>(CAMINHO_PARA_MARCAR, mensagemDeErro);
  const lista = tratamentos.dados ?? [];
  const idComQuem = useId();
  const idQuando = useId();
  const idConfirmar = useId();

  const [tratamentoId, setTratamentoId] = useState<string | null>(null);
  const [mesEscolhido, setMesEscolhido] = useState<Mes | null>(null);
  const [dia, setDia] = useState('');
  const [quando, setQuando] = useState<string | null>(null);
  const [marcada, setMarcada] = useState<MinhaConsulta | null>(null);
  const cartaoQuando = useRef<HTMLElement>(null);
  const rolarAoCarregar = useRef(false);

  /* Com um tratamento só, ele já vem escolhido. */
  const tratamento = lista.find((t) => t.id === tratamentoId) ?? (lista.length === 1 ? lista[0] : undefined);
  const livres = useConsulta<HorarioLivre[]>(tratamento?.temHorarios ? caminhoDosLivres(tratamento.id) : null, mensagemDeErro);
  const porDia = livresPorDia(livres.dados ?? []);
  const quantosPorDia = new Map([...porDia].map(([d, h]) => [d, h.length]));

  /* Uma releitura (o horário foi ocupado por outra pessoa) pode tirar o dia ou o horário
     escolhidos da lista: aí eles simplesmente deixam de valer. */
  const diaValido = porDia.has(dia) ? dia : '';
  const doDia = diaValido ? (porDia.get(diaValido) ?? []) : [];
  const escolhido = doDia.find((h) => h.quando === quando) ?? null;

  const primeiroLivre = livres.dados?.[0]?.quando;
  const ultimoLivre = livres.dados?.at(-1)?.quando;
  const mes = mesEscolhido ?? mesDe(primeiroLivre ?? hoje);

  /* Escolher com quem leva ao calendário: com três ou quatro tratamentos na lista, o
     cartão "Quando" nasce abaixo da dobra e, sem a rolagem, o toque parece não ter
     feito nada. Ela espera o cartão ter o conteúdo final (calendário, aviso ou erro):
     rolando sobre o esqueleto, a página ainda não tem altura para levá-lo ao topo e a
     rolagem para no meio do caminho. Só reage à ESCOLHA (com um tratamento só, ele já
     vem escolhido e a tela não sai do lugar). O `behavior` é o do `html`, que só é
     suave quando nenhuma das duas vias (sistema e conta) pede menos movimento. */
  const quandoPronto = !!tratamento && (!tratamento.temHorarios || !!livres.dados || !!livres.erro);
  useEffect(() => {
    if (!quandoPronto || !rolarAoCarregar.current) return;
    rolarAoCarregar.current = false;
    cartaoQuando.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [quandoPronto, tratamentoId]);

  const marcar = useAcao((erro) => {
    // Ocupado enquanto a tela estava aberta: a lista é relida e a escolha some sozinha.
    if (erro instanceof ApiError && erro.codigo === 'HORARIO_INDISPONIVEL') livres.recarregar();
    return mensagemDeErro(erro);
  });

  function escolherTratamento(id: string) {
    setTratamentoId(id);
    rolarAoCarregar.current = true;
    setMesEscolhido(null);
    setDia('');
    setQuando(null);
    marcar.limpar();
  }

  function andar(passo: -1 | 1) {
    const d = new Date(mes.ano, mes.mes + passo, 1);
    setMesEscolhido({ ano: d.getFullYear(), mes: d.getMonth() });
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!tratamento || !escolhido) return;
    const r = await marcar.executar(
      () => marcarMinhaConsulta({ acompanhamentoId: tratamento.id, data: escolhido.quando.slice(0, 10), hora: escolhido.quando.slice(11, 16) }),
      '',
    );
    if (r.ok) setMarcada(r.valor);
  }

  function marcarOutra() {
    setMarcada(null);
    setTratamentoId(null);
    setMesEscolhido(null);
    setDia('');
    setQuando(null);
    tratamentos.recarregar();
    livres.recarregar();
  }

  return (
    <div className={styles.pagina}>
      <FaixaVerde className={styles.faixa}>
        <ButtonLink to="/consultas" variant="link" inline className={styles.voltar}>
          <ArrowLeftIcon size={18} aria-hidden="true" />
          Consultas
        </ButtonLink>
        <h1 className={styles.titulo}>Marcar consulta</h1>
        <p className={styles.subtitulo}>Escolha o tratamento, o dia e um horário livre na agenda de quem atende você.</p>
      </FaixaVerde>

      {marcada ? (
        <ConsultaMarcada consulta={marcada} aoMarcarOutra={marcarOutra} />
      ) : (
        <>
          <section className={styles.cartao} aria-labelledby={idComQuem}>
            <h2 id={idComQuem} className={styles.pergunta}>
              Com quem
            </h2>
            {tratamentos.erro && <Callout tom="erro">{tratamentos.erro}</Callout>}
            {!tratamentos.dados && !tratamentos.erro && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os tratamentos" />}
            {tratamentos.dados && lista.length === 0 && (
              <p className={styles.vazio}>
                Você ainda não tem tratamento em andamento. A primeira consulta quem marca é a clínica.
              </p>
            )}
            {lista.length === 1 && <Tratamento t={lista[0]} hoje={hoje} />}
            {lista.length > 1 && (
              <fieldset className={styles.opcoes}>
                <legend className="sr-only">Escolha o tratamento</legend>
                {lista.map((t) => (
                  <label key={t.id} className={styles.opcao} data-escolhida={t.id === tratamento?.id || undefined} data-sem-horario={!t.temHorarios || undefined}>
                    <input
                      type="radio"
                      className="sr-only"
                      name={idComQuem}
                      value={t.id}
                      checked={t.id === tratamento?.id}
                      disabled={!t.temHorarios}
                      onChange={() => escolherTratamento(t.id)}
                    />
                    <Tratamento t={t} hoje={hoje} />
                  </label>
                ))}
              </fieldset>
            )}
          </section>

          {tratamento && (
            <section ref={cartaoQuando} className={`${styles.cartao} ${styles.quando}`} aria-labelledby={idQuando}>
              <h2 id={idQuando} className={styles.pergunta}>
                Quando
              </h2>
              {!tratamento.temHorarios ? (
                <p className={styles.vazio}>
                  {tratamento.profissional.nome} ainda não abriu horários na agenda. Para marcar, fale com {tratamento.clinica.nome}.
                </p>
              ) : livres.erro ? (
                <Callout tom="erro">{livres.erro}</Callout>
              ) : !livres.dados ? (
                <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os horários livres" />
              ) : livres.dados.length === 0 ? (
                <p className={styles.vazio}>
                  A agenda de {tratamento.profissional.nome} está cheia nas próximas semanas. Para marcar, fale com {tratamento.clinica.nome}.
                </p>
              ) : (
                <>
                  <div className={styles.mes}>
                    <SeletorDeMes
                      ano={mes.ano}
                      mes={mes.mes}
                      aoMudar={andar}
                      noInicio={ordem(mes) <= ordem(mesDe(hoje))}
                      noLimite={ordem(mes) >= ordem(mesDe(ultimoLivre ?? hoje))}
                      aoHoje={() => setMesEscolhido(mesDe(primeiroLivre ?? hoje))}
                    />
                    <CalendarioDeLivres
                      ano={mes.ano}
                      mes={mes.mes}
                      hoje={hoje}
                      livres={quantosPorDia}
                      selecionado={diaValido}
                      aoSelecionar={(iso) => {
                        setDia(iso);
                        setQuando(null);
                        marcar.limpar();
                      }}
                    />
                  </div>
                  {diaValido ? (
                    <div className={styles.dia}>
                      <p className={styles.diaEscolhido} aria-live="polite">
                        {diaPorExtenso(diaValido)}
                      </p>
                      <HorariosDoDia
                        horarios={doDia}
                        escolhido={escolhido?.quando ?? null}
                        aoEscolher={(q) => {
                          setQuando(q);
                          marcar.limpar();
                        }}
                      />
                    </div>
                  ) : (
                    <p className={styles.dica}>
                      <Simbolo nome="today" tamanho={1.15} />
                      Toque num dia marcado com um ponto para ver os horários.
                    </p>
                  )}
                </>
              )}
            </section>
          )}

          {tratamento && escolhido && (
            <form className={styles.cartao} aria-labelledby={idConfirmar} onSubmit={(e) => void enviar(e)}>
              <h2 id={idConfirmar} className={styles.pergunta}>
                Confira e marque
              </h2>
              <p className={styles.resumoQuando}>
                {diaPorExtenso(escolhido.quando)}, às {escolhido.quando.slice(11, 16)}
              </p>
              <ul className={styles.resumo}>
                <li>
                  <Simbolo nome="schedule" tamanho={1.15} />
                  {duracaoTexto(escolhido.duracaoMin)}
                </li>
                <li>
                  <Simbolo nome="domain" tamanho={1.15} />
                  {tratamento.clinica.nome}, com {tratamento.profissional.nome}
                </li>
                <li>
                  <Simbolo nome="clinical_notes" tamanho={1.15} />
                  {tratamento.titulo}
                </li>
              </ul>
              {marcar.erro && (
                <Callout tom="erro" role="alert">
                  {marcar.erro}
                </Callout>
              )}
              <Button type="submit" variant="primary" disabled={marcar.enviando}>
                {marcar.enviando ? 'Marcando…' : 'Marcar consulta'}
              </Button>
            </form>
          )}
        </>
      )}
    </div>
  );
}

/** Quem atende, onde, o tratamento e, se houver, a próxima consulta que ele já tem. */
function Tratamento({ t, hoje }: { t: TratamentoParaMarcar; hoje: string }) {
  return (
    <span className={styles.tratamento}>
      <span className={styles.quem}>{t.profissional.nome}</span>
      <span className={styles.linha}>
        <Simbolo nome="domain" tamanho={1} />
        {t.clinica.nome}
      </span>
      <span className={styles.linha}>
        <Simbolo nome="clinical_notes" tamanho={1} />
        {t.titulo}
      </span>
      {t.proximaConsulta && (
        <span className={styles.linha}>
          <Simbolo nome="event_upcoming" tamanho={1} />
          Próxima: {quandoCurto(t.proximaConsulta, hoje)}
        </span>
      )}
      {!t.temHorarios && <span className={styles.semHorario}>Ainda sem horários na agenda</span>}
    </span>
  );
}
