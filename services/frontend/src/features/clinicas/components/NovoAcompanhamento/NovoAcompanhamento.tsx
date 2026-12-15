import { useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { lerNumero } from '../../../../lib/numero';
import { caminhoDaBiblioteca } from '../../../acompanhamentos/api';
import { FormularioDePrescricao } from '../../../acompanhamentos/components/FormularioDePrescricao/FormularioDePrescricao';
import { intervaloPorExtenso, resumoDaConfig } from '../../../acompanhamentos/formato';
import type { NovaPrescricao } from '../../../acompanhamentos/types';
import { caminhoDosPacientesParaAgendar } from '../../../agenda/api';
import { BuscaDePaciente } from '../../../agenda/components/BuscaDePaciente/BuscaDePaciente';
import type { OpcaoDaBusca } from '../../../agenda/components/BuscaDePaciente/busca';
import type { PacienteParaAgendar } from '../../../agenda/types';
import { CamposDoContato, CONTATO_VAZIO, contatoParaEnviar, type Contato } from '../../../convites/components/CamposDoContato/CamposDoContato';
import { contatoDoConvite } from '../../../convites/envio';
import { useAuth } from '../../../auth/useAuth';
import { caminhos as caminhosDePagamento } from '../../../pagamentos/api';
import type { ContaDeRecebimento } from '../../../pagamentos/types';
import { caminhoDosProfissionaisParaAcompanhar, criarAcompanhamento, mensagemDeErro } from '../../api';
import type { ExercicioDaBiblioteca, ProfissionalParaAcompanhar } from '../../types';
import styles from './NovoAcompanhamento.module.css';

type Props = {
  clinicaId: string;
  aoCriar: () => void;
  /** Com a permissão de acompanhamentos, cria em nome de outro profissional (ACO-Q5). */
  emNomeDeOutro?: boolean;
};

type Passo = 'quem' | 'exercicios';

/** O exercício na lista, enquanto o acompanhamento não existe: o índice dele, ou `novo`. */
type Editando = number | 'novo' | null;

/** Os campos do servidor que moram no primeiro passo: um erro neles leva a pessoa de volta para lá. */
const DO_PRIMEIRO_PASSO = ['pacienteVinculoId', 'paciente', 'nome', 'contato', 'titulo', 'preco', 'profissionalVinculoId'];

const NOVO_NO_ACOMPANHAMENTO = {
  titulo: (nome: string) => `Acompanhar “${nome}”, paciente novo`,
  detalhe: 'Recebe um link para criar a conta',
  escolhido: 'Paciente novo: recebe o convite',
};

/**
 * "Novo acompanhamento", na barra da aba (ACO-L1, 22/10/2026): a janela que desce do topo,
 * em dois passos, e o acompanhamento só nasce no fim, já com os exercícios.
 *
 * 1. **Quem e o quê:** o paciente pela busca (com ou sem conta, ou alguém novo, com nome e
 *    contato), o nome e, se a clínica recebe pela plataforma, o preço (PAG-01).
 * 2. **Exercícios:** a lista do que ele vai fazer em casa. "Adicionar exercício" troca a
 *    lista pelo formulário de prescrição (com o celular ao lado), que devolve o exercício
 *    para a lista sem ir ao servidor.
 *
 * O paciente não aceita mais o acompanhamento. A nota do segundo passo diz o que acontece
 * ao criar: começa agora, começa quando ele pagar, ou começa quando ele entrar pelo convite.
 *
 * Com a permissão de acompanhamentos, o primeiro passo ganha "Quem conduz" (ACO-Q5, RF11):
 * o padrão é a própria pessoa, e a lista é a equipe ativa que o servidor devolve. Sem a
 * permissão o campo não existe, e o servidor recusaria o pedido do mesmo jeito.
 */
export function NovoAcompanhamento({ clinicaId, aoCriar, emNomeDeOutro = false }: Props) {
  const [aberto, setAberto] = useState(false);
  const [largo, setLargo] = useState(false);
  return (
    <>
      {/* "Novo" na faixa, onde o nome da aba já diz de quê; o nome inteiro vai ao leitor de tela. */}
      <Pilula icone="add" onClick={() => setAberto(true)} aria-label="Novo acompanhamento">
        Novo
      </Pilula>
      <Dialogo aberto={aberto} titulo="Novo acompanhamento" largura={largo ? 'largo' : 'estreito'} comLado={largo} aoFechar={() => setAberto(false)}>
        {aberto && (
          <Formulario clinicaId={clinicaId} aoCriar={aoCriar} emNomeDeOutro={emNomeDeOutro} aoCancelar={() => setAberto(false)} aoPrescrever={setLargo} />
        )}
      </Dialogo>
    </>
  );
}

function Formulario({ clinicaId, aoCriar, emNomeDeOutro, aoCancelar, aoPrescrever }: Props & { aoCancelar: () => void; aoPrescrever: (sim: boolean) => void }) {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const equipe = useConsulta<ProfissionalParaAcompanhar[]>(emNomeDeOutro ? caminhoDosProfissionaisParaAcompanhar(clinicaId) : null, mensagemDeErro);
  /* Os colegas que podem conduzir; a própria pessoa é a opção vazia, o padrão. */
  const colegas = (equipe.dados ?? []).filter((p) => p.id !== usuario?.id);
  const [conduz, setConduz] = useState('');
  const pacientes = useConsulta<PacienteParaAgendar[]>(caminhoDosPacientesParaAgendar(clinicaId), mensagemDeErro);
  const biblioteca = useConsulta<ExercicioDaBiblioteca[]>(caminhoDaBiblioteca(clinicaId), mensagemDeErro);
  /* Sem a conta de recebimento conectada o servidor recusa o preço (PAG-A02). O campo aparece
     mesmo assim, desabilitado e com o motivo: escondido, ninguém descobria que a plataforma
     cobra, nem o que faltava para cobrar. */
  const conta = useConsulta<ContaDeRecebimento>(caminhosDePagamento.conta(clinicaId), mensagemDeErro);
  const idDoMotivo = useId();

  const [passo, setPasso] = useState<Passo>('quem');
  const [paciente, setPaciente] = useState<OpcaoDaBusca | null>(null);
  const [contato, setContato] = useState<Contato>(CONTATO_VAZIO);
  const [titulo, setTitulo] = useState('');
  const [preco, setPreco] = useState('');
  const [prescricoes, setPrescricoes] = useState<NovaPrescricao[]>([]);
  const [editando, setEditandoBruto] = useState<Editando>(null);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    const recebidos = erro instanceof ApiError && erro.campos ? erro.campos : {};
    setCampos(recebidos);
    if (Object.keys(recebidos).some((c) => DO_PRIMEIRO_PASSO.includes(c))) setPasso('quem');
    return mensagemDeErro(erro);
  });

  const novo = paciente?.tipo === 'sem-cadastro';
  const semConta = novo || (paciente?.tipo === 'cadastrado' && paciente.paciente.semConta);
  const comPreco = preco.trim() !== '';
  const nomeDe = (id: string) => biblioteca.dados?.find((e) => e.id === id)?.nome ?? 'Exercício';

  function setEditando(e: Editando) {
    setEditandoBruto(e);
    aoPrescrever(e !== null);
  }

  /** O primeiro passo é conferido aqui só no que dá para ver; o resto, o servidor diz ao criar. */
  function continuar(ev: FormEvent) {
    ev.preventDefault();
    const erros: Record<string, string> = {};
    if (!paciente) erros.paciente = 'Escolha o paciente.';
    if (novo && !contato.telefone.trim() && !contato.email.trim()) erros.contato = 'Informe um WhatsApp ou um e-mail.';
    if (titulo.trim().length < 2) erros.titulo = 'Dê um nome de 2 a 80 letras.';
    setCampos(erros);
    if (Object.keys(erros).length === 0) setPasso('exercicios');
  }

  async function criar() {
    if (!paciente) return;
    setCampos({});
    const corpo = {
      ...(conduz ? { profissionalVinculoId: conduz } : {}),
      ...(paciente.tipo === 'cadastrado'
        ? { pacienteVinculoId: paciente.paciente.vinculoId }
        : { novoPaciente: { ...contatoParaEnviar(contato, false), nome: paciente.nome } }),
      titulo,
      preco: comPreco ? lerNumero(preco) : null,
      prescricoes,
    };
    const r = await acao.executar(() => criarAcompanhamento(clinicaId, corpo), '');
    if (!r.ok) return;
    aoCriar();
    navigate(`/clinicas/${clinicaId}/tratamentos/${r.valor.id}`);
  }

  /* ---- O formulário de prescrição, no lugar da lista ---- */
  if (passo === 'exercicios' && editando !== null && biblioteca.dados) {
    const escolhidos = new Set(prescricoes.map((p) => p.exercicioId));
    const inicial = editando === 'novo' ? undefined : prescricoes[editando];
    return (
      <FormularioDePrescricao
        modo="rascunho"
        key={String(editando)}
        biblioteca={biblioteca.dados.filter((e) => !escolhidos.has(e.id) || e.id === inicial?.exercicioId)}
        inicial={inicial}
        aoGuardar={(p) => {
          setPrescricoes((lista) => (editando === 'novo' ? [...lista, p] : lista.map((x, i) => (i === editando ? p : x))));
          setEditando(null);
        }}
        aoCancelar={() => setEditando(null)}
      />
    );
  }

  /* ---- Passo 2: os exercícios ---- */
  if (passo === 'exercicios') {
    const nome = paciente?.tipo === 'cadastrado' ? paciente.paciente.nome.split(' ')[0] : (paciente?.nome.split(' ')[0] ?? '');
    const colega = colegas.find((p) => p.vinculoId === conduz);
    const desfecho = semConta
      ? `Ao criar, o convite vai para ${(novo && contatoDoConvite(contatoNormalizado(contato))) || 'o contato da ficha'}. Começa quando ${nome} criar a conta${comPreco ? ' e pagar' : ''}.`
      : comPreco
        ? `Começa quando ${nome} pagar, por Pix ou cartão, em até 7 dias.`
        : 'Começa assim que você criar.';
    return (
      <div className={styles.form}>
        <p className={styles.passo}>
          <span>2 de 2</span> Exercícios de {titulo.trim()}
        </p>
        {colega && <p className={styles.nota}>Conduzido por {colega.nome}. O histórico da clínica registra que foi você quem criou.</p>}
        {biblioteca.erro && <Callout tom="erro">{biblioteca.erro}</Callout>}
        {prescricoes.length === 0 ? (
          <div className={styles.vazio}>
            <span className={styles.poco} aria-hidden="true">
              <Simbolo nome="physical_therapy" tamanho={1.5} />
            </span>
            <p className={styles.nota}>Nenhum exercício ainda. Dá para criar assim e adicionar depois, mas o paciente começa com a lista vazia.</p>
          </div>
        ) : (
          <ol className={styles.lista}>
            {prescricoes.map((p, i) => (
              <li key={p.exercicioId} className={styles.item}>
                <span className={styles.numero} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={styles.quem}>
                  <span className={styles.nome}>{nomeDe(p.exercicioId)}</span>
                  <span className={styles.detalhe}>
                    {resumoDaConfig(p.config)}, {intervaloPorExtenso(p.intervaloDias)}
                  </span>
                  {campos[`prescricoes.${i}`] && <span className={styles.erro}>{campos[`prescricoes.${i}`]}</span>}
                </span>
                <span className={styles.acoesDoItem}>
                  <Button type="button" variant="link" inline onClick={() => setEditando(i)}>
                    Ajustar
                  </Button>
                  <Button type="button" variant="link" inline onClick={() => setPrescricoes((l) => l.filter((_, j) => j !== i))}>
                    Tirar
                  </Button>
                </span>
              </li>
            ))}
          </ol>
        )}
        <div>
          <Pilula icone="playlist_add" onClick={() => setEditando('novo')} disabled={!biblioteca.dados?.length || prescricoes.length >= 30}>
            Adicionar exercício
          </Pilula>
          {biblioteca.dados && biblioteca.dados.length === 0 && <p className={styles.nota}>A biblioteca da clínica ainda não tem exercícios.</p>}
        </div>
        <p className={styles.desfecho} role="status">
          <Simbolo nome={semConta ? 'mail' : comPreco ? 'payments' : 'check'} tamanho={1.05} />
          {desfecho}
        </p>
        {campos.prescricoes && <p className={styles.erro}>{campos.prescricoes}</p>}
        {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
        <AcoesDoDialogo>
          <Button type="button" variant="link" inline onClick={() => setPasso('quem')} disabled={acao.enviando}>
            Voltar
          </Button>
          <Button type="button" variant="primary" size="sm" inline onClick={() => void criar()} disabled={acao.enviando}>
            {acao.enviando ? 'Criando…' : 'Criar acompanhamento'}
          </Button>
        </AcoesDoDialogo>
      </div>
    );
  }

  /* ---- Passo 1: quem e o quê ---- */
  return (
    <form className={styles.form} onSubmit={continuar} noValidate>
      <p className={styles.passo}>
        <span>1 de 2</span> Paciente e nome
      </p>
      {pacientes.erro && <Callout tom="erro">{pacientes.erro}</Callout>}
      <BuscaDePaciente
        pacientes={pacientes.dados}
        escolhido={paciente}
        aoEscolher={setPaciente}
        erro={campos.paciente ?? campos.pacienteVinculoId}
        novo={NOVO_NO_ACOMPANHAMENTO}
      />
      {novo && <CamposDoContato valor={contato} aoMudar={setContato} campos={campos} comNome={false} focar />}
      {colegas.length > 0 && (
        <div className={styles.campo}>
          <SelectField
            label="Quem conduz"
            value={conduz}
            onChange={(e) => setConduz(e.target.value)}
            options={[{ value: '', label: 'Você' }, ...colegas.map((p) => ({ value: p.vinculoId, label: p.nome }))]}
          />
          {campos.profissionalVinculoId && <p className={styles.erro}>{campos.profissionalVinculoId}</p>}
        </div>
      )}
      <div className={styles.campo}>
        <TextField label="Nome do acompanhamento" placeholder="Reabilitação do joelho" value={titulo} maxLength={80} onChange={(e) => setTitulo(e.target.value)} />
        {campos.titulo && <p className={styles.erro}>{campos.titulo}</p>}
      </div>
      {conta.dados && (
        <div className={styles.campo}>
          <CampoNumerico
            label="Preço"
            hint="opcional"
            prefixo="R$"
            valor={conta.dados.conectada ? preco : ''}
            aoMudar={setPreco}
            placeholder="0,00"
            erro={campos.preco}
            disabled={!conta.dados.conectada}
            aria-describedby={conta.dados.conectada ? undefined : idDoMotivo}
          />
          {!conta.dados.conectada && <SemContaDeRecebimento id={idDoMotivo} clinicaId={clinicaId} conta={conta.dados} />}
        </div>
      )}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline>
          Continuar
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}

/**
 * Por que o preço está desabilitado, e o que fazer: ligado ao campo por `aria-describedby`.
 * O responsável recebe o caminho (só ele conecta, e só ele vê Pagamentos no menu); quem
 * não é recebe a quem pedir. Sem Mercado Pago configurado no servidor, não há o que pedir a
 * ninguém, e a frase diz isso em vez de mandar a pessoa a um botão que falharia.
 */
function SemContaDeRecebimento({ id, clinicaId, conta }: { id: string; clinicaId: string; conta: ContaDeRecebimento }) {
  if (!conta.disponivel) {
    return (
      <p id={id} className={styles.nota}>
        A cobrança pela plataforma não está configurada neste ambiente.
      </p>
    );
  }
  if (!conta.detalhe) {
    return (
      <p id={id} className={styles.nota}>
        Para cobrar pela plataforma, o responsável pela clínica precisa conectar a conta do Mercado Pago dela em Pagamentos.
      </p>
    );
  }
  return (
    <div id={id} className={styles.motivoComAcao}>
      <p className={styles.nota}>
        {conta.detalhe.precisaReconectar
          ? 'A conta do Mercado Pago da clínica foi desconectada. Reconecte para voltar a cobrar pela plataforma.'
          : 'Para cobrar pela plataforma, conecte a conta do Mercado Pago da clínica. O valor pago cai direto nela.'}
      </p>
      <ButtonLink variant="link" inline to={`/clinicas/${clinicaId}/recebimentos`}>
        {conta.detalhe.precisaReconectar ? 'Reconectar em Pagamentos' : 'Conectar em Pagamentos'}
      </ButtonLink>
    </div>
  );
}

/** O contato como o servidor vai guardar, para a nota dizer para onde o convite vai. */
function contatoNormalizado(c: Contato) {
  const telefone = c.telefone.replace(/\D/g, '');
  return { telefone: telefone || null, email: c.email.trim().toLowerCase() || null };
}
