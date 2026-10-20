import { useState } from 'react';
import { useAcao } from '../../../hooks/useAcao';
import { useConsulta } from '../../../hooks/useConsulta';
import { abrirFolha, caminhoFolhas } from '../api';
import { nomeDaCompetencia } from '../formato';
import { mensagemDaFolha } from '../mensagens';
import type { Contracheque, Folha, FolhaResumo } from '../types';

export function useConsultaDaFolha<T>(caminho: string | null) {
  return useConsulta<T>(caminho, mensagemDaFolha);
}

export function useAcaoDaFolha() {
  return useAcao(mensagemDaFolha);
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
 */
export function useFolha(clinicaId: string) {
  const folhas = useConsultaDaFolha<FolhaResumo[]>(caminhoFolhas(clinicaId));
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const folhaId = escolhida ?? folhas.dados?.[0]?.id ?? null;
  const detalhe = useConsultaDaFolha<Folha>(folhaId ? `${caminhoFolhas(clinicaId)}/${folhaId}` : null);
  const [alterados, setAlterados] = useState<{ folhaId: string | null; porId: Record<string, Contracheque> }>(
    { folhaId: null, porId: {} });
  const abertura = useAcaoDaFolha();

  const deste = alterados.folhaId === folhaId ? alterados.porId : {};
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

  return {
    folhas, folhaId, escolher: setEscolhida, detalhe, contracheques, atualizarContracheque, abrir, abertura,
    /** Reler o detalhe: um contrato mudou e o salário dos contracheques abertos mudou com ele. */
    recarregarDetalhe: () => { setAlterados({ folhaId: null, porId: {} }); detalhe.recarregar(); },
  };
}

export type FolhaAtual = ReturnType<typeof useFolha>;
