package com.clinplay.api.modules.mensagens.canais;

/** O canal recusou ou não respondeu. A mensagem é curta: vai para o resumo do envio e para o log. */
public class FalhaNoCanal extends RuntimeException {

    public FalhaNoCanal(String mensagem) {
        super(mensagem);
    }

    public FalhaNoCanal(String mensagem, Throwable causa) {
        super(mensagem, causa);
    }
}
