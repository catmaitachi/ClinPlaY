package com.clinplay.api.modules.auth;

import java.util.UUID;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

/**
 * Extrai a identidade do JWT emitido pelo Supabase.
 *
 * <p>A identidade vem sempre do token — nunca de um {@code userId} no corpo da
 * requisição, que o cliente poderia forjar.
 */
public final class UsuarioAutenticado {

    private UsuarioAutenticado() {
    }

    /** UUID do usuário, do claim {@code sub} (o mesmo id de {@code auth.users}). */
    public static UUID id(Jwt jwt) {
        try {
            return UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException e) {
            throw new InvalidBearerTokenException("O claim 'sub' não é um UUID válido", e);
        }
    }

    /** E-mail confirmado pelo Supabase Auth. */
    public static String email(Jwt jwt) {
        return jwt.getClaimAsString("email");
    }

}
