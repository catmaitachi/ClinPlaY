import { useEffect } from 'react';
import { definirTema } from '../../../../lib/tema';
import { useAuth } from '../../useAuth';

/**
 * Escreve as preferências da conta como atributos na raiz do documento, de onde o
 * `global.css` as lê.
 *
 * Não renderiza nada, e é componente em vez de hook solto por causa de ONDE ele precisa
 * ficar: dentro do `AuthProvider` (só lá existe perfil) e fora de qualquer página (a
 * preferência vale para todas). Um hook chamado em cada página se esqueceria na próxima
 * que alguém criasse.
 *
 * **A raiz é `document.documentElement` e não o `body`**: a escala tipográfica mexe no
 * `font-size` da raiz, que é o que define o `rem` do projeto inteiro.
 *
 * **Aplicar aqui pisca uma vez, e isso é aceito.** As preferências vivem no servidor, por
 * decisão de produto, então o primeiro quadro sai com o padrão e o valor escolhido entra
 * quando o perfil chega. O caminho para eliminar o piscar é espelhar em `localStorage` e
 * aplicar antes da primeira pintura, mantendo o servidor como fonte da verdade; não foi
 * feito porque sincronizar entre dispositivos era o que se queria da escolha por servidor.
 *
 * A limpeza no desmonte não é zelo: sem ela, sair da conta deixaria a fonte grande e o
 * alto contraste ligados na landing, para o visitante seguinte da mesma aba.
 *
 * **O TEMA é a exceção a tudo acima, nos dois sentidos.** Ele não pisca, porque o script
 * inline do `index.html` já o pintou antes do primeiro quadro a partir do `localStorage`;
 * e ele NÃO é limpo no logout, porque o cache do navegador continua valendo — apagá-lo
 * faria a tela clarear de repente no instante em que a pessoa sai da conta, que é o
 * oposto do que ela pediu. Quem manda nele é o `lib/tema.ts`, e aqui só se entrega o que
 * o servidor respondeu, que vence o cache quando os dois divergem.
 */
export function AplicarPreferencias() {
  const { usuario } = useAuth();
  const preferencias = usuario?.preferencias;

  useEffect(() => {
    const raiz = document.documentElement;

    /* Fora do `if`: o tema vale com perfil e sem ele. Sem perfil, quem já estava
       aplicado continua, e é por isso que esta linha não entra no bloco de limpeza
       abaixo. */
    if (preferencias) definirTema(preferencias.tema);

    if (!preferencias) {
      /* Sem perfil não há preferência a aplicar, e o que estava aplicado tem de sair:
         este é o caminho do logout, em que o mesmo documento continua vivo. */
      delete raiz.dataset.tamanhoFonte;
      delete raiz.dataset.reduzirMovimento;
      delete raiz.dataset.altoContraste;
      delete raiz.dataset.reduzirTransparencia;
      return;
    }

    raiz.dataset.tamanhoFonte = preferencias.tamanhoFonte;
    /* Só o valor verdadeiro entra. O CSS casa com `='true'` e nunca com a ausência, o
       que é o que impede o atributo de DESLIGAR o que a media query do sistema pediu:
       a pessoa que configurou menos movimento no SO continua recebendo menos movimento
       mesmo com este campo em falso. */
    raiz.dataset.reduzirMovimento = String(preferencias.reduzirMovimento);
    raiz.dataset.altoContraste = String(preferencias.altoContraste);
    raiz.dataset.reduzirTransparencia = String(preferencias.reduzirTransparencia);
  }, [preferencias]);

  return null;
}
