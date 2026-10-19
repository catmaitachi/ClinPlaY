import { useState } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { Simbolo, type NomeSimbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { atualizarLancamento, criarLancamento, excluirLancamento } from '../../api';
import { CATEGORIAS } from '../../constants';
import { descreverCalculo, reais } from '../../formato';
import { useGestaoAcao } from '../../hooks/useGestao';
import type { Contracheque, LancamentoRequest, NaturezaLancamento } from '../../types';
import { FormularioLancamento } from '../FormularioLancamento/FormularioLancamento';
import styles from '../../gestao.module.css';

type ListaLancamentosProps = {
  clinicaId: string;
  contracheque: Contracheque;
  natureza: NaturezaLancamento;
  titulo: string;
  icone: NomeSimbolo;
  rotuloNovo: string;
  vazio: string;
  /** Folha fechada é só leitura: some todo botão de escrita, e o servidor recusaria de qualquer jeito. */
  fechada: boolean;
  aoAtualizar: (contracheque: Contracheque) => void;
};

/**
 * Os lançamentos de UMA natureza num contracheque: lista, criar e editar no lugar, remover
 * com confirmação na própria linha.
 *
 * É uma peça por natureza (descontos aqui; proventos com o RF24) porque cada uma tem o seu
 * endpoint, as suas categorias e o seu teto de percentual, e o servidor recusa a categoria
 * da outra.
 *
 * O item em edição troca de CHAVE (`editar-…`): sem isso o React reaproveitaria o botão
 * "Editar" como o "Salvar" do formulário, e o clique que abre a edição já a enviaria
 * (ver "Elemento que troca de `type`" em `docs/claude/admin-e-listas.md`).
 */
export function ListaLancamentos({
  clinicaId, contracheque, natureza, titulo, icone, rotuloNovo, vazio, fechada, aoAtualizar,
}: ListaLancamentosProps) {
  const acao = useGestaoAcao();
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const itens = contracheque.lancamentos.filter((l) => l.natureza === natureza);
  const pessoa = contracheque.funcionario.nome;
  const idTitulo = `${natureza.toLowerCase()}-${contracheque.id}`;

  function abrir(alvo: string | null) {
    setAberto(alvo);
    setConfirmando(null);
    acao.limpar();
  }

  async function salvar(dados: LancamentoRequest) {
    const editando = aberto === 'novo' ? null : aberto;
    const resultado = await acao.executar(
      () => editando
        ? atualizarLancamento(clinicaId, contracheque.id, natureza, editando, dados)
        : criarLancamento(clinicaId, contracheque.id, natureza, dados),
      editando ? `Lançamento de ${pessoa} atualizado.` : `Lançamento incluído no contracheque de ${pessoa}.`);
    if (resultado.ok) {
      setAberto(null);
      aoAtualizar(resultado.valor);
    }
  }

  async function remover(id: string) {
    const resultado = await acao.executar(() => excluirLancamento(clinicaId, contracheque.id, natureza, id),
      `Lançamento removido do contracheque de ${pessoa}.`);
    if (resultado.ok) {
      setConfirmando(null);
      aoAtualizar(resultado.valor);
    }
  }

  return (
    <section className={styles.grupo} aria-labelledby={idTitulo}>
      <div className={styles.secaoCabecalho}>
        <h3 className={styles.subtitulo} id={idTitulo}><Simbolo nome={icone} /> {titulo}</h3>
        {!fechada && aberto !== 'novo' && (
          <Button inline size="sm" variant="secondary" aria-label={`${rotuloNovo} para ${pessoa}`}
            disabled={acao.enviando} onClick={() => abrir('novo')}>{rotuloNovo}</Button>
        )}
      </div>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      <p className="sr-only" role="status">{acao.sucesso}</p>

      {itens.length === 0 && aberto !== 'novo' && <p className={styles.nota}>{vazio}</p>}
      {(itens.length > 0 || aberto === 'novo') && (
        <ul className={styles.lancamentos}>
          {itens.map((l) => {
            const rotulo = CATEGORIAS[l.categoria].rotulo;
            const calculo = descreverCalculo(l);
            if (aberto === l.id) {
              return (
                <li key={`editar-${l.id}`}>
                  <FormularioLancamento natureza={natureza} inicial={l} enviando={acao.enviando} rotuloEnviar="Salvar"
                    onSalvar={(d) => void salvar(d)} onCancelar={() => abrir(null)} />
                </li>
              );
            }
            return (
              <li key={l.id} className={styles.lancamento}>
                <span className={styles.lancamentoTexto}>
                  <strong>{l.descricao ? `${rotulo}: ${l.descricao}` : rotulo}</strong>
                  {calculo && <span className={styles.calculo}>{calculo}</span>}
                </span>
                <span className={styles.total}>{reais(l.total)}</span>
                {!fechada && (confirmando === l.id ? (
                  <div className={styles.acoes} role="group" aria-label={`Confirmar remoção de ${rotulo} de ${pessoa}`}>
                    <Button inline size="sm" variant="secondary" className={styles.perigo} disabled={acao.enviando}
                      onClick={() => void remover(l.id)}>Confirmar</Button>
                    <Button inline size="sm" variant="ghost" disabled={acao.enviando}
                      onClick={() => setConfirmando(null)}>Cancelar</Button>
                  </div>
                ) : (
                  <div className={styles.acoes}>
                    <Button inline size="sm" variant="secondary" disabled={acao.enviando}
                      aria-label={`Editar ${rotulo} de ${pessoa}`} onClick={() => abrir(l.id)}>Editar</Button>
                    <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando}
                      aria-label={`Remover ${rotulo} de ${pessoa}`}
                      onClick={() => { abrir(null); setConfirmando(l.id); }}>Remover</Button>
                  </div>
                ))}
              </li>
            );
          })}
          {aberto === 'novo' && (
            <li key="novo">
              <FormularioLancamento natureza={natureza} enviando={acao.enviando} rotuloEnviar={rotuloNovo}
                onSalvar={(d) => void salvar(d)} onCancelar={() => abrir(null)} />
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
