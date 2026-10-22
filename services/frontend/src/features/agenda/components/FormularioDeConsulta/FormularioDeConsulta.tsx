import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { mensagemDeErro } from '../../../clinicas/api';
import { useClinicaAbertaSeHouver } from '../../../clinicas/contexto';
import {
  caminhoDosHorarios,
  caminhoDosPacientesParaAgendar,
  caminhoDosProfissionaisParaAgendar,
  marcarConsulta,
  remarcarConsulta,
} from '../../api';
import { DURACAO_PADRAO, duracaoTexto, faixaDoHorario, opcoesDeDuracao } from '../../horarios';
import type { Consulta, HorariosDoProfissional, PacienteParaAgendar, ProfissionalParaAgendar } from '../../types';
import { mascaraDeTelefone } from '../../../../lib/telefone';
import { BuscaDePaciente } from '../BuscaDePaciente/BuscaDePaciente';
import type { OpcaoDaBusca } from '../BuscaDePaciente/busca';
import { EscolhaNaAgenda } from '../EscolhaNaAgenda/EscolhaNaAgenda';
import styles from './FormularioDeConsulta.module.css';

/**
 * De onde o formulário parte:
 * - `nova`: a agenda (tudo em aberto) ou o acompanhamento, com o paciente e o tratamento
 *   já escolhidos (`fixo`);
 * - `remarcar`: uma consulta que existe, e aí só dia, hora e duração mudam.
 */
export type ModoDoFormulario =
  | { tipo: 'nova'; dia?: string; fixo?: { pacienteVinculoId?: string; paciente: string; acompanhamentoId?: string; tratamento?: string } }
  | { tipo: 'remarcar'; consultaId: string; quando: string; duracaoMin?: number; paciente: string; profissionalVinculoId?: string };

type Props = {
  clinicaId: string;
  hoje: string;
  modo: ModoDoFormulario;
  aoConcluir: (consulta: Consulta) => void;
  aoCancelar: () => void;
};

type Contato = 'telefone' | 'email';

/**
 * Marcar ou remarcar uma consulta da agenda (`spec/modulos/agenda.md`). Em cima, quem:
 * o paciente pela busca (quem não aparece entra só com nome e telefone ou e-mail,
 * AGE-L1), o tratamento se ele tiver algum ativo (AGE-L2) e, para quem tem a permissão
 * de agenda, o profissional (AGE-L4). Embaixo, quando: o dia escolhido NA agenda de
 * quem vai atender, com a hora e a duração na lateral. A duração nasce da faixa de
 * atendimento em que a hora cai; fora de todas, a tela avisa e deixa marcar (AGE-Q5).
 *
 * Todas as regras são do servidor; aqui os erros dele voltam embaixo de cada campo.
 */
export function FormularioDeConsulta({ clinicaId, hoje, modo, aoConcluir, aoCancelar }: Props) {
  const nova = modo.tipo === 'nova';
  const fixo = nova ? modo.fixo : undefined;
  const aberta = useClinicaAbertaSeHouver();
  const pacientes = useConsulta<PacienteParaAgendar[]>(nova && !fixo ? caminhoDosPacientesParaAgendar(clinicaId) : null, mensagemDeErro);
  const profissionais = useConsulta<ProfissionalParaAgendar[]>(nova ? caminhoDosProfissionaisParaAgendar(clinicaId) : null, mensagemDeErro);

  const [paciente, setPaciente] = useState<OpcaoDaBusca | null>(null);
  const [contato, setContato] = useState<Contato>('telefone');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [acompanhamentoId, setAcompanhamentoId] = useState(fixo?.acompanhamentoId ?? '');
  const [profissional, setProfissional] = useState(modo.tipo === 'remarcar' ? (modo.profissionalVinculoId ?? '') : '');
  const [data, setData] = useState(modo.tipo === 'remarcar' ? modo.quando.slice(0, 10) : (modo.dia ?? ''));
  const [hora, setHora] = useState(modo.tipo === 'remarcar' ? modo.quando.slice(11, 16) : '');
  /** Vazio é "a da faixa": a duração só vai ao servidor quando a pessoa escolhe outra. */
  const [duracao, setDuracao] = useState(modo.tipo === 'remarcar' && modo.duracaoMin ? String(modo.duracaoMin) : '');

  const eu = profissionais.dados?.find((p) => p.eu);
  const escolhido = profissional || eu?.vinculoId || '';
  const paraOutro = Boolean(eu && escolhido && escolhido !== eu.vinculoId);
  const horarios = useConsulta<HorariosDoProfissional>(
    escolhido || modo.tipo === 'remarcar' ? caminhoDosHorarios(clinicaId, paraOutro || modo.tipo === 'remarcar' ? escolhido || undefined : undefined) : null,
    mensagemDeErro,
  );
  const faixas = horarios.dados?.faixas ?? [];
  const faixa = faixaDoHorario(faixas, data, hora);
  const duracaoDaFaixa = faixa?.duracaoMin ?? DURACAO_PADRAO;
  const foraDaFaixa = faixas.length > 0 && Boolean(data) && /^\d{2}:\d{2}$/.test(hora) && !faixa;

  /* O dia da agenda de quem vai atender: a própria, do painel, ou a do colega, da agenda da equipe. */
  const agendaDoEscolhido = paraOutro ? aberta?.painel?.agendaDaEquipe?.filter((c) => c.profissional.vinculoId === escolhido) : undefined;

  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  const tratamentos = paciente?.tipo === 'cadastrado' ? paciente.paciente.acompanhamentos : [];

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setCampos({});
    const duracaoMin = duracao ? Number(duracao) : undefined;
    const r = await acao.executar(() => {
      if (modo.tipo === 'remarcar') return remarcarConsulta(modo.consultaId, { data, hora, duracaoMin });
      return marcarConsulta(clinicaId, {
        profissionalVinculoId: paraOutro ? escolhido : undefined,
        pacienteVinculoId: fixo?.pacienteVinculoId ?? (paciente?.tipo === 'cadastrado' ? paciente.paciente.vinculoId : undefined),
        pacienteSemCadastro:
          !fixo && paciente?.tipo === 'sem-cadastro'
            ? { nome: paciente.nome, ...(contato === 'telefone' ? { telefone } : { email }) }
            : undefined,
        acompanhamentoId: acompanhamentoId || undefined,
        data,
        hora,
        duracaoMin,
      });
    }, '');
    if (r.ok) aoConcluir(r.valor);
  }

  const conhecidos = ['paciente', 'contato', 'acompanhamentoId', 'data', 'hora', 'duracaoMin'];
  const erroGeral = acao.erro && !conhecidos.some((c) => campos[c]) ? acao.erro : '';
  const nomeDoPaciente = modo.tipo === 'remarcar' ? modo.paciente : fixo?.paciente;

  return (
    <form className={styles.form} onSubmit={(e) => void enviar(e)} noValidate>
      {(pacientes.erro || profissionais.erro) && <Callout tom="erro">{pacientes.erro || profissionais.erro}</Callout>}

      <div className={styles.quem}>
        {nomeDoPaciente ? (
          <div className={styles.resumo}>
            <span className={styles.rotulo}>Paciente</span>
            <p className={styles.valor}>
              <Simbolo nome="person" tamanho={1.1} className={styles.icone} />
              {nomeDoPaciente}
            </p>
            {fixo?.tratamento && (
              <p className={styles.sub}>
                <Simbolo nome="clinical_notes" tamanho={1} className={styles.icone} />
                {fixo.tratamento}
              </p>
            )}
          </div>
        ) : (
          <BuscaDePaciente
            pacientes={pacientes.dados}
            escolhido={paciente}
            aoEscolher={(o) => {
              setPaciente(o);
              const so = o?.tipo === 'cadastrado' && o.paciente.acompanhamentos.length === 1 ? o.paciente.acompanhamentos[0].id : '';
              setAcompanhamentoId(so);
            }}
            erro={campos.paciente}
          />
        )}

        {!fixo && paciente?.tipo === 'sem-cadastro' && (
          <div className={styles.contato}>
            <Segmentado<Contato>
              legenda="Contato"
              valor={contato}
              opcoes={[
                { value: 'telefone', label: 'Telefone' },
                { value: 'email', label: 'E-mail' },
              ]}
              onMudar={setContato}
              compacto
            />
            {contato === 'telefone' ? (
              <TextField
                label="Telefone"
                // Escolhido "sem cadastro", o foco vem para o contato: é o que falta.
                autoFocus
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="(11) 98765-4321"
                value={telefone}
                onChange={(e) => setTelefone(mascaraDeTelefone(e.target.value))}
                aria-invalid={Boolean(campos.contato) || undefined}
              />
            ) : (
              <TextField
                label="E-mail"
                autoFocus
                type="email"
                autoComplete="off"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(campos.contato) || undefined}
              />
            )}
            {campos.contato && <p className={styles.erro}>{campos.contato}</p>}
          </div>
        )}

        {!fixo && tratamentos.length > 0 && (
          <div className={styles.campo}>
            <SelectField
              label="Tratamento"
              value={acompanhamentoId}
              onChange={(e) => setAcompanhamentoId(e.target.value)}
              options={[{ value: '', label: 'Sem tratamento' }, ...tratamentos.map((t) => ({ value: t.id, label: t.titulo }))]}
              aria-invalid={Boolean(campos.acompanhamentoId) || undefined}
            />
            {campos.acompanhamentoId && <p className={styles.erro}>{campos.acompanhamentoId}</p>}
          </div>
        )}

        {nova && profissionais.dados && profissionais.dados.length > 1 && (
          <SelectField
            label="Profissional"
            value={escolhido}
            onChange={(e) => setProfissional(e.target.value)}
            options={profissionais.dados.map((p) => ({ value: p.vinculoId, label: p.eu ? `${p.nome} (você)` : p.nome }))}
          />
        )}
      </div>

      <EscolhaNaAgenda
        data={data}
        aoEscolher={setData}
        hoje={hoje}
        erro={campos.data}
        atual={modo.tipo === 'remarcar' ? modo.quando : null}
        consultas={agendaDoEscolhido}
      >
        <div className={styles.horario}>
          <div className={styles.campo}>
            <TextField label="Horário" type="time" step={900} value={hora} onChange={(e) => setHora(e.target.value)} required aria-invalid={Boolean(campos.hora) || undefined} />
            {campos.hora && <p className={styles.erro}>{campos.hora}</p>}
          </div>
          <div className={styles.campo}>
            <SelectField
              label="Duração"
              value={duracao}
              onChange={(e) => setDuracao(e.target.value)}
              options={[
                {
                  value: '',
                  label:
                    modo.tipo === 'remarcar' ? 'A mesma de antes' : faixa ? `${duracaoTexto(duracaoDaFaixa)}, da faixa` : `${duracaoTexto(DURACAO_PADRAO)}, o padrão`,
                },
                ...opcoesDeDuracao(faixa?.duracaoMin ?? null).map((m) => ({ value: String(m), label: duracaoTexto(m) })),
              ]}
              aria-invalid={Boolean(campos.duracaoMin) || undefined}
            />
            {campos.duracaoMin && <p className={styles.erro}>{campos.duracaoMin}</p>}
          </div>
        </div>
        {foraDaFaixa && (
          <Callout tom="aviso">{paraOutro ? 'Fora dos horários de atendimento deste profissional.' : 'Fora dos seus horários de atendimento.'} Dá para marcar assim mesmo.</Callout>
        )}
      </EscolhaNaAgenda>

      {erroGeral && <Callout tom="erro">{erroGeral}</Callout>}

      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando || !data || (nova && !fixo && !paciente)}>
          {acao.enviando ? (nova ? 'Marcando…' : 'Remarcando…') : nova ? 'Marcar consulta' : 'Remarcar'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
