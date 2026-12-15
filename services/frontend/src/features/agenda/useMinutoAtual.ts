import { useEffect, useState } from 'react';
import { minutosDoDia } from './relogio';

/**
 * Os minutos do dia agora, relidos na virada de cada minuto enquanto `ativo`
 * (a Agenda só liga no dia de hoje). Ao voltar para a aba, relê na hora: o
 * navegador segura o relógio de aba escondida.
 */
export function useMinutoAtual(ativo: boolean): number {
  const [minutos, setMinutos] = useState(() => minutosDoDia(new Date()));

  useEffect(() => {
    if (!ativo) return;
    let espera: ReturnType<typeof setTimeout>;
    const reler = () => {
      const agora = new Date();
      setMinutos(minutosDoDia(agora));
      clearTimeout(espera);
      espera = setTimeout(reler, 60_000 - (agora.getSeconds() * 1000 + agora.getMilliseconds()) + 50);
    };
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') reler();
    };
    reler();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearTimeout(espera);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [ativo]);

  return minutos;
}
