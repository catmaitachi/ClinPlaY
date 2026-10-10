import { useRef, useState } from 'react';
import { mensagemAdmin } from '../mensagens';

export function useAdminAcao() {
  const trava = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    if (trava.current) return false;
    trava.current = true;
    setEnviando(true); setErro(''); setSucesso('');
    try {
      await acao(); setSucesso(mensagem); return true;
    } catch (falha) { setErro(mensagemAdmin(falha)); return false; }
    finally { trava.current = false; setEnviando(false); }
  }
  return { executar, enviando, erro, sucesso, limpar: () => { setErro(''); setSucesso(''); } };
}
