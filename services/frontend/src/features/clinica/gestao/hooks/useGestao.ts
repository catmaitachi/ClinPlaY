import { useState } from 'react';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { abrirFolha, caminhoFolhas, fecharFolha } from '../api';
import { nomeDaCompetencia } from '../formato';
import { mensagemGestao } from '../mensagens';
import type { Contracheque, Folha, FolhaResumo } from '../types';

export function useGestaoConsulta<T>(caminho: string | null) {
  return useConsulta<T>(caminho, mensagemGestao);
}

export function useGestaoAcao() {
  return useAcao(mensagemGestao);
}

/**
 * A folha aberta na tela: a lista de competências, a escolhida e o detalhe dela.
 *
 * ---- A escolhida é derivada, não copiada ----
 *
 * Sem escolha explícita, a folha é a mais recente da lista. Guardar isso num estado
 * preenchido por efeito quando a lista chegasse gastaria um render mostrando "nenhuma
 * folha" (ver "Não espelhe prop em estado com efeito" no CLAUDE.md).
 *
 * ---- O contracheque alterado entra por cima do detalhe ----
 *
 * Toda escrita de lançamento devolve o contracheque já somado. Reler a folha inteira a
 * cada desconto apagaria todos os cartões da tela enquanto a resposta não volta; em vez
 * disso, o contracheque devolvido substitui o da leitura, pela chave da folha (trocar de
 * competência descarta as substituições da anterior sem efeito nenhum).
 *
 * @param inicial a folha que a tela abre primeiro, quando vem de um link (o "Ver o cálculo"
 *     do contracheque leva a competência junto). Só a primeira: depois, quem escolhe é a pessoa
 */
export function useFolha(clinicaId: string, inicial: string | null = null) {
  const folhas = useGestaoConsulta<FolhaResumo[]>(caminhoFolhas(clinicaId));
  const [escolhida, setEscolhida] = useState<string | null>(inicial);
  const folhaId = escolhida ?? folhas.dados?.[0]?.id ?? null;
  const detalhe = useGestaoConsulta<Folha>(folhaId ? `${caminhoFolhas(clinicaId)}/${folhaId}` : null);
  const [alterados, setAlterados] = useState<{ folhaId: string | null; porId: Record<string, Contracheque> }>(
    { folhaId: null, porId: {} });
  const abertura = useGestaoAcao();
  const fechamento = useGestaoAcao();

  const deste = alterados.folhaId === folhaId ? alterados.porId : {};
  /* A escolhida está fechada: pela lista (o "(fechada)" do seletor) ou pelo detalhe, o que
     chegar primeiro. É o que esconde todo botão de escrita e troca a prévia pelo comprovante. */
  const fechada = !!folhas.dados?.find((f) => f.id === folhaId)?.fechada || !!detalhe.dados?.fechada;
  const contracheques = detalhe.dados?.contracheques.map((c) => deste[c.id] ?? c) ?? [];

  function atualizarContracheque(contracheque: Contracheque) {
    setAlterados((atual) => ({
      folhaId,
      porId: { ...(atual.folhaId === folhaId ? atual.porId : {}), [contracheque.id]: contracheque },
    }));
  }

  async function abrir(competencia: string) {
    const resultado = await abertura.executar(() => abrirFolha(clinicaId, competencia),
      `Folha de ${nomeDaCompetencia(competencia)} pronta.`);
    if (resultado.ok) {
      setAlterados({ folhaId: null, porId: {} });
      setEscolhida(resultado.valor.id);
      folhas.recarregar();
      detalhe.recarregar();
    }
    return resultado.ok;
  }

  /**
   * RF28. Relê a lista (o "(fechada)" no seletor) e o detalhe (os totais passam a ser os
   * gravados), e descarta os contracheques alterados: depois do fechamento, nenhum deles muda.
   */
  async function fechar() {
    const alvo = detalhe.dados;
    if (!alvo) return false;
    const resultado = await fechamento.executar(() => fecharFolha(clinicaId, alvo.id),
      `Folha de ${nomeDaCompetencia(alvo.competencia)} fechada. O contracheque de cada um já é o comprovante do mês.`);
    if (resultado.ok) {
      setAlterados({ folhaId: null, porId: {} });
      folhas.recarregar();
      detalhe.recarregar();
    }
    return resultado.ok;
  }

  return {
    folhas, folhaId, escolher: setEscolhida, detalhe, contracheques, fechada, atualizarContracheque, abrir, abertura,
    fechar, fechamento,
    /** Reler o detalhe: um contrato mudou e o salário dos contracheques abertos mudou com ele. */
    recarregarDetalhe: () => { setAlterados({ folhaId: null, porId: {} }); detalhe.recarregar(); },
  };
}

export type FolhaAtual = ReturnType<typeof useFolha>;
