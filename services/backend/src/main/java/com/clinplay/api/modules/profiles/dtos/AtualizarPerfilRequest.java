package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;

import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

/** Campos que o próprio usuário pode alterar. Papel e status não estão aqui de propósito. */
public record AtualizarPerfilRequest(
        @NotBlank @Size(max = Usuario.NOME_TAMANHO_MAXIMO) String nome,
        @NotBlank @Size(max = 20) String telefone,
        @NotNull @Past LocalDate nascimento,
        String avatar) {

}
