package com.clinplay.api.modules.identidade.dispositivos.models.enums;

/**
 * Categoria do aparelho de uma sessão, deduzida do {@code User-Agent}.
 *
 * <p>É o contrato com o cliente, que escolhe o ícone a partir dele; o texto exibido é
 * decisão de apresentação e mora lá, como a porcentagem de {@code TamanhoFonte}.
 *
 * <p>{@link #DESCONHECIDO} não é erro: o agente pode faltar, e um app nativo costuma se
 * anunciar pela biblioteca HTTP, não pelo aparelho.
 */
public enum TipoDispositivo {

    COMPUTADOR,
    CELULAR,
    TABLET,
    DESCONHECIDO;

}
