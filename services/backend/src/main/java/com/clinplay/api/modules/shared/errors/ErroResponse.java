package com.clinplay.api.modules.shared.errors;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Formato único de erro da API.
 *
 * @param codigo  identificador estável do erro (ex.: {@code PERFIL_NAO_ENCONTRADO})
 * @param mensagem texto legível por humanos, sujeito a mudar
 * @param campos  erros por campo, quando a falha é de validação
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErroResponse(String codigo, String mensagem, Map<String, String> campos) {

    public ErroResponse(String codigo, String mensagem) {
        this(codigo, mensagem, null);
    }

}
