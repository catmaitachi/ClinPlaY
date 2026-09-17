package com.clinplay.api.modules.auth;

import java.util.UUID;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

/**
 * Extrai do JWT do Supabase a sessão de onde a requisição partiu.
 *
 * <p>É o par de {@link UsuarioAutenticado}: aquele diz QUEM, este diz DE QUAL LOGIN. O
 * GoTrue grava o id da linha de {@code auth.sessions} no claim {@code session_id} de todo
 * access token que emite, e é por ele que um token é amarrado ao aparelho que o recebeu.
 */
public final class SessaoAutenticada {

    public static final String CLAIM = "session_id";

    private SessaoAutenticada() {
    }

    /**
     * UUID da sessão, do claim {@code session_id}.
     *
     * <p>Token sem o claim é recusado, e não tratado como "sessão desconhecida, deixa
     * passar": aceitá-lo criaria um token que nenhuma revogação alcança.
     */
    public static UUID id(Jwt jwt) {
        String valor = jwt.getClaimAsString(CLAIM);
        if (valor == null) {
            throw new InvalidBearerTokenException("O token não traz o claim 'session_id'");
        }
        try {
            return UUID.fromString(valor);
        } catch (IllegalArgumentException e) {
            throw new InvalidBearerTokenException("O claim 'session_id' não é um UUID válido", e);
        }
    }

}
