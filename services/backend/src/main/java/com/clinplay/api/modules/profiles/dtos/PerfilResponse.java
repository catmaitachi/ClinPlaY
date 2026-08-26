package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.councils.dtos.ConselhoResponse;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Perfil como o cliente o enxerga. É um DTO explícito, e não a entidade serializada,
 * para que mudanças no modelo não quebrem o web nem um futuro app.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PerfilResponse(
        UUID id,
        String email,
        String nome,
        String telefone,
        LocalDate nascimento,
        String avatar,
        Role papel,
        StatusConta status,
        DadosProfissionaisResponse dadosProfissionais) {

    /** Presente apenas quando o usuário é fisioterapeuta. */
    public record DadosProfissionaisResponse(
            String registro,
            String especialidade,
            ConselhoResponse conselho,
            boolean verificado) {
    }

    public static PerfilResponse de(Usuario usuario) {
        return new PerfilResponse(
                usuario.getId(),
                usuario.getEmail(),
                usuario.getNome(),
                usuario.getTelefone(),
                usuario.getNascimento(),
                usuario.getAvatar(),
                usuario.getPapel(),
                usuario.getStatus(),
                usuario instanceof Fisioterapeuta fisio ? dadosDe(fisio) : null);
    }

    private static DadosProfissionaisResponse dadosDe(Fisioterapeuta fisio) {
        return new DadosProfissionaisResponse(
                fisio.getRegistro(),
                fisio.getEspecialidade(),
                ConselhoResponse.de(fisio.getConselho()),
                fisio.isVerificado());
    }

}
