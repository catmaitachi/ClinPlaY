import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { finalizarTratamento, mensagemDeErro, renomearTratamento } from '../../api';
import type { AcompanhamentoDto } from '../../types';
import styles from './CabecaDoTratamento.module.css';

type Props = {
  a: AcompanhamentoDto;
  /** A linha de quem, onde e quando, que a página monta para cada lado. */
  quem: ReactNode;
  aoMudar: (a: AcompanhamentoDto) => void;
};

const SITUACAO: Partial<Record<AcompanhamentoDto['situacao'], string>> = {
  PROPOSTO: 'Aguardando aceite',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  FINALIZADO: 'Finalizado',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

/**
 * O nome do tratamento e, para quem pode mudá-lo (ACO-13, ACO-14), renomear e
 * finalizar ali mesmo. Finalizar pede confirmação dizendo a consequência; o
 * resto do tratamento continua na tela, agora só para consulta.
 */
export function CabecaDoTratamento({ a, quem, aoMudar }: Props) {
  const [modo, setModo] = useState<'ler' | 'renomear' | 'finalizar'>('ler');
  const [titulo, setTitulo] = useState(a.titulo);
  const [erroDoCampo, setErroDoCampo] = useState('');
  const acao = useAcao((erro) => {
    setErroDoCampo(erro instanceof ApiError ? (erro.campos?.titulo ?? '') : '');
    return mensagemDeErro(erro);
  });

  async function renomear(ev: FormEvent) {
    ev.preventDefault();
    const r = await acao.executar(() => renomearTratamento(a.id, titulo), '');
    if (r.ok) {
      setModo('ler');
      aoMudar(r.valor);
    }
  }

  async function finalizar() {
    const r = await acao.executar(() => finalizarTratamento(a.id), '');
    if (r.ok) {
      setModo('ler');
      aoMudar(r.valor);
    }
  }

  const situacao = SITUACAO[a.situacao];
  const primeiroNome = a.paciente.nome.split(' ')[0];

  return (
    <header className={styles.cabeca}>
      {modo === 'renomear' ? (
        <form className={styles.renomear} onSubmit={(ev) => void renomear(ev)} noValidate>
          <div className={styles.campo}>
            <TextField label="Nome do tratamento" value={titulo} maxLength={80} onChange={(e) => setTitulo(e.target.value)} autoFocus required />
            {erroDoCampo && <p className={styles.erro}>{erroDoCampo}</p>}
          </div>
          <div className={styles.botoes}>
            <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
              {acao.enviando ? 'Salvando…' : 'Salvar nome'}
            </Button>
            <Button
              type="button"
              variant="link"
              inline
              onClick={() => {
                setTitulo(a.titulo);
                setErroDoCampo('');
                setModo('ler');
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.linha}>
          <h1 className={styles.titulo}>
            {a.titulo}
            {situacao && <span className={styles.situacao}>{situacao}</span>}
          </h1>
          {a.podeEditar && modo === 'ler' && (
            <div className={styles.acoes}>
              <Button type="button" variant="link" inline size="sm" onClick={() => setModo('renomear')}>
                <Simbolo nome="edit" tamanho={1.05} />
                Renomear
              </Button>
              {a.situacao === 'ATIVO' && (
                <button type="button" className={styles.finalizar} onClick={() => setModo('finalizar')}>
                  <Simbolo nome="flag" tamanho={1.05} />
                  Finalizar
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {quem}

      {modo === 'finalizar' && (
        <div className={styles.confirmar} role="group" aria-label="Finalizar o tratamento">
          <p className={styles.aviso}>
            Finalizar encerra o tratamento: os exercícios param de liberar e {primeiroNome} passa a só consultar o histórico. Não dá para desfazer.
          </p>
          <div className={styles.botoes}>
            <button type="button" className={styles.perigo} onClick={() => void finalizar()} disabled={acao.enviando}>
              {acao.enviando ? 'Finalizando…' : 'Finalizar tratamento'}
            </button>
            <Button type="button" variant="link" inline onClick={() => setModo('ler')} disabled={acao.enviando}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {acao.erro && !erroDoCampo && <Callout tom="erro">{acao.erro}</Callout>}
    </header>
  );
}
