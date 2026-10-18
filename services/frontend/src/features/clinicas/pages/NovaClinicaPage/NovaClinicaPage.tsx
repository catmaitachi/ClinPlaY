import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { criarClinica, mensagemDeErro } from '../../api';
import type { NovaClinica } from '../../types';
import styles from '../formularios.module.css';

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

/**
 * Criar a própria clínica (CLI-01, CLI-04): quem cria vira o responsável. Os
 * campos são os da spec; a validação que vale é a do servidor, e o erro volta no
 * campo certo.
 */
export function NovaClinicaPage() {
  const navigate = useNavigate();
  const [dados, setDados] = useState<NovaClinica>({ nome: '', cnpj: '', tag: '', uf: '', cidade: '', especialidade: '' });
  const [tagTocada, setTagTocada] = useState(false);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  const mudar = (campo: keyof NovaClinica) => (valor: string) =>
    setDados((d) => ({ ...d, [campo]: valor, ...(campo === 'nome' && !tagTocada ? { tag: tagDoNome(valor) } : {}) }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setCampos({});
    const r = await acao.executar(() => criarClinica(dados), '');
    if (r.ok) navigate(`/clinicas/${r.valor.id}/tratamentos`, { replace: true });
  }

  const erro = (campo: string) => campos[campo] && <p className={styles.erro}>{campos[campo]}</p>;

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Criar uma clínica</h1>
        <p className={styles.resumo}>Você vira o responsável. A clínica começa a receber pacientes quando tiver um plano.</p>
      </header>

      <form className={styles.form} onSubmit={(e) => void enviar(e)} noValidate>
        <div className={styles.campoLargo}>
          <TextField label="Nome da clínica" value={dados.nome} onChange={(e) => mudar('nome')(e.target.value)} autoComplete="organization" required />
          {erro('nome')}
        </div>
        <div className={styles.campo}>
          <TextField label="CNPJ" inputMode="numeric" value={dados.cnpj} onChange={(e) => mudar('cnpj')(e.target.value)} placeholder="00.000.000/0000-00" required />
          {erro('cnpj')}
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
          <SelectField label="Estado" placeholder="Escolha" options={UFS} value={dados.uf} onChange={(e) => mudar('uf')(e.target.value)} required />
          {erro('uf')}
        </div>
        <div className={styles.campo}>
          <TextField label="Cidade" value={dados.cidade} onChange={(e) => mudar('cidade')(e.target.value)} autoComplete="address-level2" required />
          {erro('cidade')}
        </div>
        <div className={styles.campoLargo}>
          <TextField
            label="Especialidade"
            hint="· escolha ou digite"
            list="especialidades"
            value={dados.especialidade}
            onChange={(e) => mudar('especialidade')(e.target.value)}
            required
          />
          <datalist id="especialidades">
            {ESPECIALIDADES.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
          {erro('especialidade')}
        </div>

        {acao.erro && Object.keys(campos).length === 0 && (
          <div className={styles.campoLargo}>
            <Callout tom="erro">{acao.erro}</Callout>
          </div>
        )}

        <div className={styles.acoes}>
          <Button type="submit" variant="primary" inline disabled={acao.enviando}>
            {acao.enviando ? 'Criando…' : 'Criar clínica'}
          </Button>
          <ButtonLink to="/dashboard" variant="link" inline>
            Cancelar
          </ButtonLink>
        </div>
      </form>
    </div>
  );
}
