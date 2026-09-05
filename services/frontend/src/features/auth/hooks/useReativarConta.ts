import { useState } from 'react';
import { reativarConta } from '../api';

/**
 * Desfaz a desabilitação da conta, enquanto o prazo de retenção não venceu.
 *
 * O `recarregarPerfil` no fim é o que faz a tela sair sozinha: com o perfil de volta em
 * `ATIVO`, a própria página redireciona para o painel. Aqui ele PODE acender o `loading`
 * do contexto sem estragar nada, ao contrário do que acontece no meio de um formulário,
 * porque não há campo preenchido para apagar da tela.
 *
 * O `try/finally` é a construção que o React Compiler não sabe compilar, e é por isso que
 * ele mora num hook e não no componente: quem perde a memoização é este arquivo, e o JSX
 * da página segue compilado. O `finally` fica pelo motivo de sempre — ele desliga o sinal
 * de envio em todo caminho de saída, inclusive nos que ainda não existem.
 */
export function useReativarConta(recarregarPerfil: () => Promise<void>) {
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const reativar = async () => {
    setErro('');
    setEnviando(true);

    try {
      await reativarConta();
      await recarregarPerfil();
    } catch {
      setErro('Não foi possível reativar a conta. Tente de novo em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  return { erro, enviando, reativar };
}
