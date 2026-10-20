package com.clinplay.api.modules.identidade.dispositivos.errors;

import org.springframework.http.HttpStatus;

import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Os erros de negócio do módulo de sessões, no mesmo formato das fábricas de
 * {@link ApiException}.
 *
 * <p>Moram aqui, e não junto das outras em {@code ApiException}, só porque este módulo
 * nasceu sem mexer em arquivo existente. As assinaturas já seguem o padrão de lá para a
 * mudança, quando vier, ser só de endereço.
 */
public final class SessaoErros {

    private SessaoErros() {
    }

    /**
     * Vale para "não existe" E para "é de outra conta", com a mesma resposta. Distinguir os
     * dois diria a quem tenta ids alheios quais deles são sessões de verdade.
     */
    public static ApiException sessaoNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "SESSAO_NAO_ENCONTRADA",
                "Sessão não encontrada.");
    }

    /**
     * Encerrar a própria sessão por aqui é recusado, e não por zelo: sair deste aparelho é
     * o logout, que o cliente faz direto no Supabase e que também limpa o que ficou guardado
     * no navegador. Apagar só a linha deixaria o cliente com um refresh token morto e sem
     * saber disso até a próxima renovação falhar.
     */
    public static ApiException sessaoAtual() {
        return new ApiException(HttpStatus.CONFLICT, "SESSAO_ATUAL",
                "Esta é a sessão deste dispositivo. Para sair dele, use a opção de sair da conta.");
    }

}
