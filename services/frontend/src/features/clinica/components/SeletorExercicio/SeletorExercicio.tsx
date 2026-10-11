import { useState, type KeyboardEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ROTULO_REGIAO } from '../../constants';
import { resumoConfig } from '../../formato';
import { useClinicaConsulta } from '../../hooks/useClinica';
import type { Exercicio, Pagina } from '../../types';
import styles from '../../clinica.module.css';

type SeletorExercicioProps = { clinicaId: string; jaNoPlano: string[]; onEscolher: (e: Exercicio) => void; onFechar: () => void };

/**
 * "Adicionar da biblioteca": busca nos exercícios PUBLICADOS da clínica. Mesma regra do
 * seletor de paciente para não aninhar formulário. O que já está no plano aparece
 * desabilitado, porque o servidor recusa o mesmo exercício duas vezes.
 */
export function SeletorExercicio({ clinicaId, jaNoPlano, onEscolher, onFechar }: SeletorExercicioProps) {
  const [termo, setTermo] = useState('');
  const [busca, setBusca] = useState('');
  const resultado = useClinicaConsulta<Pagina<Exercicio>>(
    `/api/clinicas/${clinicaId}/exercicios?${new URLSearchParams({ busca, porPagina: '8' })}`);

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); setBusca(termo); }
  }

  return (
    <div className={styles.painel} role="group" aria-label="Adicionar exercício da biblioteca">
      <div className={styles.barra}>
        <div className={styles.busca}>
          <TextField label="Buscar na biblioteca" type="search" maxLength={100} value={termo}
            onChange={(e) => setTermo(e.target.value)} onKeyDown={aoTeclar} />
        </div>
        <Button inline variant="secondary" onClick={() => setBusca(termo)}>Buscar</Button>
        <Button inline variant="ghost" onClick={onFechar}>Fechar</Button>
      </div>
      {resultado.erro && <p className={styles.nota} role="alert">{resultado.erro}</p>}
      {resultado.carregando && <p className={styles.nota} role="status">Buscando…</p>}
      {resultado.dados && (resultado.dados.itens.length ? (
        <ul className={styles.lista} aria-label="Exercícios encontrados">
          {resultado.dados.itens.map((e) => {
            const noPlano = jaNoPlano.includes(e.id);
            return (
              <li key={e.id} className={styles.cabecalho}>
                <span>
                  <span className={styles.nome}>{e.nome}</span>
                  <span className={styles.email}>{ROTULO_REGIAO[e.regiao]} · {resumoConfig(e.config)}{e.jogo ? ' · com jogo' : ''}</span>
                </span>
                <Button inline size="sm" disabled={noPlano} onClick={() => onEscolher(e)}>{noPlano ? 'No plano' : 'Adicionar'}</Button>
              </li>
            );
          })}
        </ul>
      ) : <p className={styles.nota}>{busca ? 'Nenhum exercício com essa busca.' : 'A biblioteca da clínica está vazia.'}</p>)}
    </div>
  );
}
