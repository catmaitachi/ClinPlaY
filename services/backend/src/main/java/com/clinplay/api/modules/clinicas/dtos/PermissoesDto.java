package com.clinplay.api.modules.clinicas.dtos;

import com.clinplay.api.modules.clinicas.models.Permissoes;

import jakarta.validation.constraints.NotNull;

public record PermissoesDto(
        @NotNull Boolean dono,
        @NotNull Boolean adminExercicios,
        @NotNull Boolean adminPacientes,
        @NotNull Boolean adminProfissionais,
        @NotNull Boolean adminClinica,
        @NotNull Boolean adminAcompanhamentos,
        @NotNull Boolean adminAgenda,
        @NotNull Boolean adminFolha) {

    public static PermissoesDto de(Permissoes p) {
        return new PermissoesDto(p.isDono(), p.isAdminExercicios(), p.isAdminPacientes(),
                p.isAdminProfissionais(), p.isAdminClinica(), p.isAdminAcompanhamentos(),
                p.isAdminAgenda(), p.isAdminFolha());
    }

    public Permissoes paraModelo() {
        return new Permissoes(dono, adminExercicios, adminPacientes, adminProfissionais,
                adminClinica, adminAcompanhamentos, adminAgenda, adminFolha);
    }

}
