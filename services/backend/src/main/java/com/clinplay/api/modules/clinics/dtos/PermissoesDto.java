package com.clinplay.api.modules.clinics.dtos;

import com.clinplay.api.modules.clinics.models.Permissoes;

import jakarta.validation.constraints.NotNull;

public record PermissoesDto(
        @NotNull Boolean dono,
        @NotNull Boolean adminExercicios,
        @NotNull Boolean adminPacientes,
        @NotNull Boolean adminProfissionais,
        @NotNull Boolean adminClinica,
        @NotNull Boolean adminTratamentos,
        @NotNull Boolean adminAgenda,
        @NotNull Boolean adminFolha) {

    public static PermissoesDto de(Permissoes p) {
        return new PermissoesDto(p.isDono(), p.isAdminExercicios(), p.isAdminPacientes(),
                p.isAdminProfissionais(), p.isAdminClinica(), p.isAdminTratamentos(),
                p.isAdminAgenda(), p.isAdminFolha());
    }

    public Permissoes paraModelo() {
        return new Permissoes(dono, adminExercicios, adminPacientes, adminProfissionais,
                adminClinica, adminTratamentos, adminAgenda, adminFolha);
    }

}
