import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import type { AoVivoDaClinica } from './types';

/** De quanto em quanto tempo o trilho relê, com a aba à vista. */
const INTERVALO_MS = 6000;

/**
 * O trilho ao vivo: lê agora e de novo a cada poucos segundos, só com a aba à
 * vista (aba em segundo plano não gasta rede). Quando chega um evento que a tela
 * ainda não tinha, avisa por `aoChegarNovidade`, e devolve os ids novos para o
 * trilho marcá-los por um instante. O que a própria pessoa fez (aprovar um
 * pedido) chega por `reler`, sem esperar o relógio.
 *
 * Com o backend, o tempo real (plano 01) avisa a mudança e este hook passa a reler
 * por aviso em vez de por relógio; a tela não muda.
 */
export function useAoVivo(caminho: string, aoChegarNovidade: () => void) {
  const [dados, setDados] = useState<{ caminho: string; valor: AoVivoDaClinica } | null>(null);
  const [novos, setNovos] = useState<ReadonlySet<string>>(new Set());
  const [versao, setVersao] = useState(0);
  const conhecidos = useRef<{ caminho: string; ids: Set<string> } | null>(null);
  const avisar = useRef(aoChegarNovidade);

  useEffect(() => {
    avisar.current = aoChegarNovidade;
  });

  useEffect(() => {
    let vivo = true;
    const ler = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const valor = await api<AoVivoDaClinica>(caminho);
        if (!vivo) return;
        const ids = new Set([...valor.eventos.map((e) => e.id), ...(valor.solicitacoes ?? []).map((s) => s.id)]);
        const antes = conhecidos.current?.caminho === caminho ? conhecidos.current.ids : null;
        const chegaram = antes ? [...ids].filter((id) => !antes.has(id)) : [];
        conhecidos.current = { caminho, ids };
        setDados({ caminho, valor });
        if (chegaram.length) {
          setNovos(new Set(chegaram));
          avisar.current();
        }
      } catch {
        /* o trilho é complemento: sem resposta, fica o que já estava */
      }
    };
    void ler();
    const relogio = window.setInterval(() => void ler(), INTERVALO_MS);
    document.addEventListener('visibilitychange', ler);
    return () => {
      vivo = false;
      window.clearInterval(relogio);
      document.removeEventListener('visibilitychange', ler);
    };
  }, [caminho, versao]);

  return {
    aoVivo: dados?.caminho === caminho ? dados.valor : null,
    novos,
    /** Lê já, depois de uma ação na tela. */
    reler: () => setVersao((v) => v + 1),
  };
}
