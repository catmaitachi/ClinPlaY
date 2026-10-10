package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

/**
 * Provisionamento do perfil, chamado logo depois do signup no Supabase.
 *
 * <p>Não há campo de status: quem decide é o servidor, pelo papel. E não há id nem
 * e-mail — os dois vêm do JWT.
 *
 * <p>{@code registro}, {@code especialidade} e {@code conselhoId} só se aplicam a
 * {@link Role#FISIOTERAPEUTA}.
 */
public record CriarPerfilRequest(
        @NotNull Role tipo,
        @NotBlank @Size(max = Usuario.NOME_TAMANHO_MAXIMO) String nome,
        @NotBlank @Size(max = 20) String telefone,
        @NotNull @Past LocalDate nascimento,
        String avatar,
        @Size(max = 30) String registro,
        @Size(max = 255) String especialidade,
        UUID conselhoId) {

}
