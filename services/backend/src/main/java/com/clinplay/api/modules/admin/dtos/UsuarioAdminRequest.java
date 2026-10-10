package com.clinplay.api.modules.admin.dtos;

import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UsuarioAdminRequest(
        @NotBlank @Email @Size(max = 254) String email,
        @NotNull @Valid CriarPerfilRequest perfil) {
}
