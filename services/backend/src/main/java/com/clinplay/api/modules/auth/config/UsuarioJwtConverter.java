package com.clinplay.api.modules.auth.config;

import java.util.List;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

import lombok.RequiredArgsConstructor;

/**
 * Monta as authorities a partir do banco, não de claims do token.
 *
 * <p>O JWT do Supabase prova <em>quem</em> é o usuário; o papel e o status vêm de
 * {@code clinplay.usuarios} a cada requisição. Isso custa uma consulta por PK e, em
 * troca, aprovar ou bloquear uma conta passa a valer no request seguinte — sem esperar
 * o refresh do token.
 *
 * <table>
 *   <tr><td>Sem perfil</td><td>{@code ROLE_SEM_PERFIL}</td></tr>
 *   <tr><td>BLOQUEADO / INATIVO</td><td>{@code ROLE_BLOQUEADO} / {@code ROLE_INATIVO}</td></tr>
 *   <tr><td>ATIVO</td><td>{@code ROLE_<papel>}</td></tr>
 * </table>
 */
@Component
@RequiredArgsConstructor
public class UsuarioJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    /** Autenticado no Supabase, mas ainda sem perfil no ClinPlaY. */
    public static final String ROLE_SEM_PERFIL = "ROLE_SEM_PERFIL";

    private final UsuarioRepository usuarios;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        String authority = usuarios.findById(UsuarioAutenticado.id(jwt))
                .map(UsuarioJwtConverter::authorityDe)
                .orElse(ROLE_SEM_PERFIL);

        return new JwtAuthenticationToken(
                jwt,
                List.of(new SimpleGrantedAuthority(authority)),
                jwt.getSubject());
    }

    private static String authorityDe(Usuario usuario) {
        return switch (usuario.getStatus()) {
            case ATIVO -> "ROLE_" + usuario.getPapel().name();
            case BLOQUEADO -> "ROLE_BLOQUEADO";
            case INATIVO -> "ROLE_INATIVO";
        };
    }

}
