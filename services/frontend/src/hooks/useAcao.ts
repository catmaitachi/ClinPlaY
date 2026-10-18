import { useRef, useState } from 'react';

/**
 * Uma escrita por vez, com o estado de envio, erro e sucesso.
 *
 * A trava é um `ref`, e não o estado `enviando`: o estado só muda no próximo render, e
 * um clique duplo rápido passaria duas vezes antes disso.
 *
 * Devolve `{ ok, valor }` e não o valor solto: uma exclusão bem-sucedida também devolve
 * `undefined`, e sem o `ok` ela seria indistinguível de uma falha.
 */
type Resultado<T> = { ok: true; valor: T } | { ok: false };

export function useAcao(traduzir: (erro: unknown) => string) {
  const trava = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  async function executar<T>(acao: () => Promise<T>, mensagem: string): Promise<Resultado<T>> {
    if (trava.current) return { ok: false };
    trava.current = true;
    setEnviando(true); setErro(''); setSucesso('');
    try {
      const valor = await acao();
      setSucesso(mensagem);
      return { ok: true, valor };
    } catch (falha) {
      setErro(traduzir(falha));
      return { ok: false };
    } finally {
      trava.current = false;
      setEnviando(false);
    }
  }
  return { executar, enviando, erro, sucesso, avisar: setSucesso, limpar: () => { setErro(''); setSucesso(''); } };
}
