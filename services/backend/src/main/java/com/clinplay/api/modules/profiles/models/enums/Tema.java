package com.clinplay.api.modules.profiles.models.enums;

/**
 * Tema de cor da interface.
 *
 * <p><b>É tri-estado, e essa é a diferença para as outras três preferências.</b> Reduzir
 * movimento, alto contraste e reduzir transparência só LIGAM: a media query do sistema
 * operacional é um piso que o produto não pode rebaixar, porque quem a configurou tem uma
 * necessidade estabelecida. O tema não é isso — {@code prefers-color-scheme} é preferência
 * de gosto, e ter o sistema no escuro e este produto no claro é escolha legítima. Por isso
 * existe um valor para "siga o sistema" e ele é o padrão.
 *
 * <p>Qual cor cada valor produz é decisão de APRESENTAÇÃO e mora no CSS, como a
 * porcentagem de {@link TamanhoFonte}. Este enum é só o contrato entre cliente e servidor.
 */
public enum Tema {

    /** Segue o {@code prefers-color-scheme} do aparelho. É o que toda conta nova recebe. */
    SISTEMA,
    CLARO,
    ESCURO;

}
