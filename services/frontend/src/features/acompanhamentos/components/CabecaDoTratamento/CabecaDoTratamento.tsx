import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { finalizarTratamento, mensagemDeErro, renomearTratamento } from '../../api';
import type { AcompanhamentoDto } from '../../types';
import styles from './CabecaDoTratamento.module.css';

type Props = {
  a: AcompanhamentoDto;
  /** A linha de quem, onde e quando, que a página monta para cada lado. */
  quem?: ReactNode;
  /**
   * Para quem conduz: o paciente vira o título, com a foto, e o nome do
   * acompanhamento desce para baixo dele. O profissional pensa pelo paciente.
   */
  paciente?: { nome: string; retrato: ReactNode; detalhe?: ReactNode };
  aoMudar: (a: AcompanhamentoDto) => void;
};

type Janela = 'renomear' | 'finalizar' | null;

const SITUACAO: Partial<Record<AcompanhamentoDto['situacao'], string>> = {
  AGUARDANDO_PACIENTE: 'Esperando o paciente entrar',
  PROPOSTO: 'Proposto',
  AGUARDANDO_PAGAMENTO: 'Esperando o pagamento',
  FINALIZADO: 'Finalizado',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

/**
 * O nome do acompanhamento e, para quem pode mudá-lo (ACO-13, ACO-14), as ações dele
 * lado a lado e com o mesmo desenho: renomear e finalizar. Marcar ou trocar a
 * consulta fica junto da barra até ela (`AteAConsulta`). Cada uma abre uma janela que desce do
 * topo; finalizar diz a consequência antes, e o resto do acompanhamento continua na
 * tela, agora só para consulta.
 */
export function CabecaDoTratamento({ a, quem, paciente, aoMudar }: Props) {
  const [janela, setJanela] = useState<Janela>(null);
  const ativo = a.situacao === 'ATIVO';
  /* O que ainda espera o paciente ou o pagamento não começou: ele se cancela, não se finaliza (ACO-P3). */
  const esperando = a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO';
  const situacao = SITUACAO[a.situacao];
  const concluir = (novo: AcompanhamentoDto) => {
    setJanela(null);
    aoMudar(novo);
  };
  const fechar = () => setJanela(null);

  const etiqueta = situacao && <span className={styles.situacao}>{situacao}</span>;
  const acoes = a.podeEditar && (
    <div className={styles.acoes}>
      <Pilula icone="edit" onClick={() => setJanela('renomear')}>
        Renomear
      </Pilula>
      {(ativo || esperando) && (
        <Pilula icone="flag" tom="perigo" onClick={() => setJanela('finalizar')}>
          {esperando ? 'Cancelar' : 'Finalizar'}
        </Pilula>
      )}
    </div>
  );

  return (
    <header className={styles.cabeca}>
      {paciente ? (
        <div className={styles.linha}>
          <div className={styles.identidade}>
            <span className={styles.retrato} aria-hidden="true">
              {paciente.retrato}
            </span>
            <div className={styles.quem}>
              <h1 className={styles.titulo}>{paciente.nome}</h1>
              <p className={styles.tratamento}>
                {a.titulo}
                {etiqueta}
              </p>
              {paciente.detalhe}
            </div>
          </div>
          {acoes}
        </div>
      ) : (
        <div className={styles.linha}>
          <h1 className={styles.titulo}>
            {a.titulo}
            {etiqueta}
          </h1>
          {acoes}
        </div>
      )}

      {quem}

      <Dialogo aberto={janela === 'renomear'} titulo="Renomear o acompanhamento" aoFechar={fechar}>
        <Renomear a={a} aoSalvar={concluir} aoCancelar={fechar} />
      </Dialogo>
      <Dialogo aberto={janela === 'finalizar'} titulo={esperando ? 'Cancelar o acompanhamento' : 'Finalizar o acompanhamento'} aoFechar={fechar}>
        <Finalizar a={a} aoSalvar={concluir} aoCancelar={fechar} />
      </Dialogo>
    </header>
  );
}

type AcaoDaJanela = { a: AcompanhamentoDto; aoSalvar: (a: AcompanhamentoDto) => void; aoCancelar: () => void };

function Renomear({ a, aoSalvar, aoCancelar }: AcaoDaJanela) {
  const [titulo, setTitulo] = useState(a.titulo);
  const [erroDoCampo, setErroDoCampo] = useState('');
  const acao = useAcao((erro) => {
    setErroDoCampo(erro instanceof ApiError ? (erro.campos?.titulo ?? '') : '');
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    const r = await acao.executar(() => renomearTratamento(a.id, titulo), '');
    if (r.ok) aoSalvar(r.valor);
  }

  return (
    <form className={styles.janela} onSubmit={(ev) => void enviar(ev)} noValidate>
      <div className={styles.campo}>
        <TextField label="Nome do acompanhamento" value={titulo} maxLength={80} onChange={(e) => setTitulo(e.target.value)} autoFocus required />
        {erroDoCampo && <p className={styles.erro}>{erroDoCampo}</p>}
      </div>
      {acao.erro && !erroDoCampo && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
          {acao.enviando ? 'Salvando…' : 'Salvar nome'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}

function Finalizar({ a, aoSalvar, aoCancelar }: AcaoDaJanela) {
  const acao = useAcao(mensagemDeErro);
  const primeiroNome = a.paciente.nome.split(' ')[0];
  const esperando = a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO';

  async function finalizar() {
    const r = await acao.executar(() => finalizarTratamento(a.id), '');
    if (r.ok) aoSalvar(r.valor);
  }

  return (
    <div className={styles.janela}>
      <p className={styles.aviso}>
        {esperando
          ? `O acompanhamento ainda não começou. Ele é cancelado com os exercícios montados, e ${primeiroNome} não chega a vê-lo. Não dá para desfazer.`
          : `Os exercícios param de liberar e ${primeiroNome} passa a só consultar o histórico. Não dá para desfazer.`}
      </p>
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Voltar
        </Button>
        <Button type="button" variant="perigo" size="sm" inline onClick={() => void finalizar()} disabled={acao.enviando}>
          {acao.enviando ? (esperando ? 'Cancelando…' : 'Finalizando…') : esperando ? 'Cancelar acompanhamento' : 'Finalizar acompanhamento'}
        </Button>
      </AcoesDoDialogo>
    </div>
  );
}
