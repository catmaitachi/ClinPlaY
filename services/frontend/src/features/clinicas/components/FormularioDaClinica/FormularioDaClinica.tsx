import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { mensagemDeErro } from '../../api';
import type { EdicaoDaClinica } from '../../types';
import styles from './FormularioDaClinica.module.css';

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const ESPECIALIDADES = ['Ortopedia', 'Neurofuncional', 'Fisioterapia respiratória', 'Fisioterapia esportiva', 'Fisioterapia pediátrica', 'Uroginecologia', 'Geriatria'];

/** A tag nasce do nome: minúsculas, sem acento, hífen no lugar do espaço. A pessoa pode trocar. */
const tagDoNome = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);

type Props<T> = {
  inicial: EdicaoDaClinica;
  /** Criar não pergunta a visibilidade: a clínica nasce privada (CLI-Q1). */
  comVisibilidade: boolean;
  /** Ao criar, a tag acompanha o nome até a pessoa mexer nela. */
  tagSegueONome: boolean;
  rotuloEnviar: string;
  enviar: (dados: EdicaoDaClinica) => Promise<T>;
  aoConcluir: (resposta: T) => void;
  cancelar: ReactNode;
  /** Dentro de uma janela: as ações vão para o rodapé dela, à direita, com "Cancelar" antes. */
  naJanela?: boolean;
};

/**
 * Os dados da clínica (CLI-04): nome, tag, CNPJ opcional, estado, cidade e
 * especialidade, e a visibilidade na busca quando é edição. Serve para criar e
 * para editar; a validação que vale é a do servidor, e o erro volta no campo.
 */
export function FormularioDaClinica<T>({ inicial, comVisibilidade, tagSegueONome, rotuloEnviar, enviar, aoConcluir, cancelar, naJanela = false }: Props<T>) {
  const [dados, setDados] = useState(inicial);
  const [tagTocada, setTagTocada] = useState(!tagSegueONome);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  const mudar = (campo: keyof EdicaoDaClinica) => (valor: string) =>
    setDados((d) => ({ ...d, [campo]: valor, ...(campo === 'nome' && !tagTocada ? { tag: tagDoNome(valor) } : {}) }));

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setCampos({});
    const r = await acao.executar(() => enviar(dados), '');
    if (r.ok) aoConcluir(r.valor);
  }

  const erro = (campo: string) => campos[campo] && <p className={styles.erro}>{campos[campo]}</p>;

  return (
    <form className={styles.form} onSubmit={(e) => void aoEnviar(e)} noValidate>
      <div className={styles.largo}>
        <TextField label="Nome da clínica" value={dados.nome} onChange={(e) => mudar('nome')(e.target.value)} autoComplete="organization" required />
        {erro('nome')}
      </div>
      <div className={styles.campo}>
        <TextField
          label="Tag"
          hint="· como achar a clínica na busca"
          value={dados.tag}
          onChange={(e) => {
            setTagTocada(true);
            mudar('tag')(e.target.value.toLowerCase());
          }}
          required
        />
        {erro('tag')}
      </div>
      <div className={styles.campo}>
        <TextField
          label="CNPJ"
          hint="· opcional"
          inputMode="numeric"
          value={dados.cnpj}
          onChange={(e) => mudar('cnpj')(e.target.value)}
          placeholder="00.000.000/0000-00"
        />
        {erro('cnpj')}
      </div>
      <div className={styles.campo}>
        <SelectField label="Estado" placeholder="Escolha" options={UFS} value={dados.uf} onChange={(e) => mudar('uf')(e.target.value)} required />
        {erro('uf')}
      </div>
      <div className={styles.campo}>
        <TextField label="Cidade" value={dados.cidade} onChange={(e) => mudar('cidade')(e.target.value)} autoComplete="address-level2" required />
        {erro('cidade')}
      </div>
      <div className={styles.largo}>
        <TextField
          label="Especialidade"
          hint="· escolha ou digite"
          list="especialidades-da-clinica"
          value={dados.especialidade}
          onChange={(e) => mudar('especialidade')(e.target.value)}
          required
        />
        <datalist id="especialidades-da-clinica">
          {ESPECIALIDADES.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>
        {erro('especialidade')}
      </div>

      {comVisibilidade && (
        <label className={styles.visibilidade}>
          <input
            type="checkbox"
            className={styles.caixa}
            checked={dados.publica}
            onChange={(e) => setDados((d) => ({ ...d, publica: e.target.checked }))}
          />
          <span className={styles.texto}>
            <span className={styles.rotulo}>Aparecer na busca de clínicas</span>
            <span className={styles.detalhe}>Pacientes e profissionais acham a clínica e pedem para entrar. Você aprova cada pedido.</span>
          </span>
        </label>
      )}

      {acao.erro && Object.keys(campos).length === 0 && (
        <div className={styles.largo}>
          <Callout tom="erro">{acao.erro}</Callout>
        </div>
      )}

      {naJanela ? (
        <div className={styles.rodape}>
          <AcoesDoDialogo>
            {cancelar}
            <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
              {acao.enviando ? 'Salvando…' : rotuloEnviar}
            </Button>
          </AcoesDoDialogo>
        </div>
      ) : (
        <div className={styles.acoes}>
          <Button type="submit" variant="primary" inline disabled={acao.enviando}>
            {acao.enviando ? 'Salvando…' : rotuloEnviar}
          </Button>
          {cancelar}
        </div>
      )}
    </form>
  );
}
