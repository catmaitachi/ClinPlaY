import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import campo from '../../../../components/ui/fieldStyles.module.css';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import type { PacienteParaAgendar } from '../../types';
import { opcoesDaBusca, type OpcaoDaBusca } from './busca';
import styles from './BuscaDePaciente.module.css';

type Props = {
  /** `null` enquanto a lista carrega. */
  pacientes: readonly PacienteParaAgendar[] | null;
  escolhido: OpcaoDaBusca | null;
  aoEscolher: (opcao: OpcaoDaBusca | null) => void;
  erro?: string;
  /** Como a opção de quem não está na lista se apresenta; a agenda e o acompanhamento dizem coisas diferentes. */
  novo?: { titulo: (nome: string) => string; detalhe: string; escolhido: string };
};

const NOVO_NA_AGENDA = {
  titulo: (nome: string) => `Marcar “${nome}”, paciente novo`,
  detalhe: 'Fica na clínica com o nome e um contato',
  escolhido: 'Paciente novo: só nome e contato',
};

const tratamentos = (n: number) => (n === 0 ? 'Sem tratamento ativo' : n === 1 ? '1 tratamento ativo' : `${n} tratamentos ativos`);

/** A linha de baixo de cada paciente: quem não tem conta diz isso antes (CLI-L1). */
const detalheDe = (p: PacienteParaAgendar) => (p.semConta ? `Sem conta · ${tratamentos(p.acompanhamentos.length).toLowerCase()}` : tratamentos(p.acompanhamentos.length));

/**
 * O paciente da consulta (AGE-05): digita-se o nome e a lista abaixo mostra quem
 * combina, com ou sem conta. Quem não aparece entra pela última opção, "paciente novo",
 * só com o nome; o contato vem no campo seguinte do formulário, e ele fica na clínica sem
 * conta (AGE-L1, revista pela CLI-L1).
 *
 * É um combobox do padrão ARIA 1.2: o foco fica no campo, as setas andam pela lista
 * (`aria-activedescendant`), Enter escolhe e Esc fecha. A lista entra no fluxo, logo
 * abaixo do campo, e não por cima: dentro da janela, uma camada solta seria cortada
 * pela borda dela. Escolhido, o campo vira uma linha com o nome e "Trocar".
 */
export function BuscaDePaciente({ pacientes, escolhido, aoEscolher, erro, novo = NOVO_NA_AGENDA }: Props) {
  const id = useId();
  const campoRef = useRef<HTMLInputElement>(null);
  const [termo, setTermo] = useState('');
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(0);
  const opcoes = pacientes ? opcoesDaBusca(pacientes, termo) : [];
  const idDaLista = `${id}-lista`;
  const idDaOpcao = (i: number) => `${id}-opcao-${i}`;
  const idDoErro = `${id}-erro`;

  function escolher(o: OpcaoDaBusca) {
    aoEscolher(o);
    setAberta(false);
    setTermo('');
  }

  function teclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAberta(true);
      setAtiva((i) => Math.min(i + 1, opcoes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAtiva((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && aberta && opcoes[ativa]) {
      e.preventDefault();
      escolher(opcoes[ativa]);
    } else if (e.key === 'Escape' && aberta) {
      // Fecha a lista sem fechar a janela em volta.
      e.preventDefault();
      e.stopPropagation();
      setAberta(false);
    }
  }

  if (escolhido) {
    const cadastrado = escolhido.tipo === 'cadastrado';
    const nome = cadastrado ? escolhido.paciente.nome : escolhido.nome;
    return (
      <div className={styles.campo}>
        <span className={campo.label}>Paciente</span>
        <div className={styles.escolhido}>
          <span className={styles.retrato} aria-hidden="true">
            {cadastrado ? <RetratoDoPaciente nome={nome} avatar={escolhido.paciente.avatar} /> : <Simbolo nome="person_add" tamanho={1.15} />}
          </span>
          <span className={styles.quem}>
            <span className={styles.nome}>{nome}</span>
            <span className={styles.detalhe}>{cadastrado ? detalheDe(escolhido.paciente) : novo.escolhido}</span>
          </span>
          <button
            type="button"
            className={styles.trocar}
            onClick={() => {
              aoEscolher(null);
              setTermo(nome);
              setAberta(true);
              setAtiva(0);
              requestAnimationFrame(() => campoRef.current?.focus());
            }}
          >
            Trocar
          </button>
        </div>
        {erro && (
          <p className={styles.erro} id={idDoErro}>
            {erro}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={styles.campo}>
      <label className={campo.label} htmlFor={id}>
        Paciente
      </label>
      <div className={campo.control}>
        <span className={campo.icon}>
          <Simbolo nome="search" tamanho={1.2} />
        </span>
        <input
          ref={campoRef}
          id={id}
          className={`${campo.input} ${campo.comIcone}`}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          placeholder={pacientes ? 'Digite o nome do paciente' : 'Carregando os pacientes…'}
          disabled={!pacientes}
          value={termo}
          aria-expanded={aberta && opcoes.length > 0}
          aria-controls={idDaLista}
          aria-autocomplete="list"
          aria-activedescendant={aberta && opcoes[ativa] ? idDaOpcao(ativa) : undefined}
          aria-invalid={Boolean(erro) || undefined}
          aria-describedby={erro ? idDoErro : undefined}
          onChange={(e) => {
            setTermo(e.target.value);
            setAberta(true);
            setAtiva(0);
          }}
          onFocus={() => setAberta(true)}
          onBlur={() => setAberta(false)}
          onKeyDown={teclar}
        />
      </div>
      {erro && (
        <p className={styles.erro} id={idDoErro}>
          {erro}
        </p>
      )}
      <ul id={idDaLista} role="listbox" aria-label="Pacientes" className={styles.lista} hidden={!aberta || opcoes.length === 0}>
        {opcoes.map((o, i) => (
          <li
            key={o.tipo === 'cadastrado' ? o.paciente.vinculoId : 'sem-cadastro'}
            id={idDaOpcao(i)}
            role="option"
            aria-selected={i === ativa}
            className={styles.opcao}
            data-sem-cadastro={o.tipo === 'sem-cadastro' || undefined}
            // mousedown, e não click: o click viria depois do blur, com a lista já fechada.
            onMouseDown={(e) => {
              e.preventDefault();
              escolher(o);
            }}
            onMouseEnter={() => setAtiva(i)}
          >
            <span className={styles.retrato} aria-hidden="true">
              {o.tipo === 'cadastrado' ? <RetratoDoPaciente nome={o.paciente.nome} avatar={o.paciente.avatar} /> : <Simbolo nome="person_add" tamanho={1.15} />}
            </span>
            <span className={styles.quem}>
              {o.tipo === 'cadastrado' ? (
                <>
                  <span className={styles.nome}>{o.paciente.nome}</span>
                  <span className={styles.detalhe}>{detalheDe(o.paciente)}</span>
                </>
              ) : (
                <>
                  <span className={styles.nome}>{novo.titulo(o.nome)}</span>
                  <span className={styles.detalhe}>{novo.detalhe}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      {pacientes && termo.trim().length > 0 && opcoes.length === 0 && (
        <p className={styles.dica} role="status">
          Continue digitando o nome.
        </p>
      )}
    </div>
  );
}
