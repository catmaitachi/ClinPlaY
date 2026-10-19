import { useState, type KeyboardEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useClinicaConsulta } from '../../hooks/useClinica';
import type { PacienteMembro, Pagina, Pessoa as PessoaTipo } from '../../types';
import { Pessoa } from '../Pessoa/Pessoa';
import styles from '../../clinica.module.css';

type SeletorPacienteProps = { clinicaId: string; valor: PessoaTipo | null; onMudar: (p: PessoaTipo | null) => void; disabled?: boolean };

/**
 * Escolhe o paciente do tratamento entre os PACIENTES DA CLÍNICA (a regra de segurança:
 * só se atende quem é da mesma clínica, e o servidor confere de novo ao salvar).
 *
 * Vive dentro do formulário do tratamento, e formulário dentro de formulário é HTML
 * inválido: a busca dispara pelo botão ou pelo Enter interceptado, nunca por `submit`,
 * que mandaria o tratamento inteiro.
 */
export function SeletorPaciente({ clinicaId, valor, onMudar, disabled }: SeletorPacienteProps) {
  const [termo, setTermo] = useState('');
  const [busca, setBusca] = useState<string | null>(null);
  const resultado = useClinicaConsulta<Pagina<PacienteMembro>>(busca === null ? null
    : `/api/clinicas/${clinicaId}/pacientes?${new URLSearchParams({ busca, porPagina: '8' })}`);

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); setBusca(termo); }
  }

  if (valor) {
    return (
      <div className={styles.cabecalho}>
        <Pessoa nome={valor.nome} detalhe={valor.email} avatar={valor.avatar} />
        {!disabled && <Button inline size="sm" variant="secondary" onClick={() => { onMudar(null); setBusca(''); }}>Trocar paciente</Button>}
      </div>
    );
  }

  return (
    <div className={styles.pilha}>
      <div className={styles.barra}>
        <div className={styles.busca}>
          <TextField label="Paciente" type="search" placeholder="Buscar paciente vinculado…" maxLength={100} disabled={disabled}
            value={termo} onChange={(e) => setTermo(e.target.value)} onKeyDown={aoTeclar} />
        </div>
        <Button inline variant="secondary" disabled={disabled} onClick={() => setBusca(termo)}>Buscar</Button>
      </div>
      {resultado.erro && <p className={styles.nota} role="alert">{resultado.erro}</p>}
      {resultado.carregando && <p className={styles.nota} role="status">Buscando…</p>}
      {resultado.dados && (resultado.dados.itens.length ? (
        <ul className={styles.lista} aria-label="Pacientes encontrados">
          {resultado.dados.itens.map((p) => (
            <li key={p.id} className={styles.cabecalho}>
              <Pessoa nome={p.nome} detalhe={p.email} avatar={p.avatar} />
              <Button inline size="sm" onClick={() => onMudar({ id: p.usuarioId, nome: p.nome, email: p.email, avatar: p.avatar })}>Escolher</Button>
            </li>
          ))}
        </ul>
      ) : <p className={styles.nota}>Nenhum paciente da clínica com esse nome ou e-mail. Pacientes entram pela tag da clínica ou por convite.</p>)}
    </div>
  );
}
