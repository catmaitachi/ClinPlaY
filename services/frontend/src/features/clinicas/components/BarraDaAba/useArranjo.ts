import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { escolherArranjo, type Escolha, type Medidas } from './arranjo';

const NIVEIS = ['0', '1', '2', '3'] as const;

/**
 * Mede o console e escolhe o arranjo e o nível de compacto. Para medir, o console
 * passa um instante ao modo `data-medindo` (tudo numa linha, sem quebra, a busca
 * na medida mínima) em cada nível de compacto, lê as larguras naturais dos
 * módulos e volta, tudo antes da pintura: ninguém vê o modo de medida. A medida
 * não depende do arranjo da vez, então não oscila.
 *
 * `reserva` é o que a consulta ainda pode ganhar ao filtrar (a contagem no botão e
 * o "Limpar filtros"): entra na conta desde já, para escolher um filtro não
 * empurrar o console para outro arranjo.
 */
export function useArranjo(placa: RefObject<HTMLElement | null>, reserva: number): Escolha {
  const [escolha, setEscolha] = useState<Escolha>({ arranjo: 'linha', compacto: 0 });
  const medirRef = useRef<() => void>(() => {});

  // A cada render: o conteúdo dos módulos pode ter mudado (um botão a mais, um rótulo).
  useLayoutEffect(() => {
    medirRef.current = () => {
      const el = placa.current;
      if (!el) return;
      const compactoDaVez = el.getAttribute('data-compacto');
      el.setAttribute('data-medindo', '');
      const estilo = getComputedStyle(el);
      const largura = el.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      const modulo = (nome: string) => el.querySelector<HTMLElement>(`:scope > [data-modulo='${nome}']`);
      const contexto = modulo('contexto');
      const consulta = modulo('consulta');
      const acoes = modulo('acoes');
      const periodo = modulo('periodo');
      const largo = (m: HTMLElement | null) => (m ? m.getBoundingClientRect().width : 0);
      const presentes = [contexto, consulta, acoes, periodo].filter((m): m is HTMLElement => m !== null);

      const niveis = NIVEIS.map((nivel): Medidas => {
        el.setAttribute('data-compacto', nivel);
        // A separação real entre dois vizinhos, com a divisória: do fim de um ao começo do próximo.
        const separacao = presentes.length > 1 ? presentes[1].getBoundingClientRect().left - presentes[0].getBoundingClientRect().right : 0;
        return { largura, contexto: largo(contexto), consulta: consulta ? largo(consulta) + reserva : 0, acoes: largo(acoes), periodo: largo(periodo), separacao };
      });

      if (compactoDaVez === null) el.removeAttribute('data-compacto');
      else el.setAttribute('data-compacto', compactoDaVez);
      el.removeAttribute('data-medindo');
      const nova = escolherArranjo(niveis);
      setEscolha((atual) => (atual.arranjo === nova.arranjo && atual.compacto === nova.compacto ? atual : nova));
    };
    medirRef.current();
  });

  // Só a largura do console importa: a altura muda com o próprio arranjo.
  useLayoutEffect(() => {
    const el = placa.current;
    if (!el) return;
    let ultima = el.clientWidth;
    const observador = new ResizeObserver(() => {
      if (el.clientWidth === ultima) return;
      ultima = el.clientWidth;
      medirRef.current();
    });
    observador.observe(el);
    // A webfont muda a largura dos rótulos sem mudar a do console.
    let vivo = true;
    void document.fonts?.ready.then(() => vivo && medirRef.current());
    return () => {
      vivo = false;
      observador.disconnect();
    };
  }, [placa]);

  return escolha;
}
