package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.profiles.models.Paciente;

/**
 * O paciente como a EQUIPE da clínica o vê. Telefone e nascimento ficam de fora: são
 * dados do perfil, e a equipe ainda não tem tela que precise deles.
 */
public record PacienteMembroResponse(UUID id, UUID usuarioId, String nome, String email,
        String avatar, Instant vinculadoEm) {

    public static PacienteMembroResponse de(ClinPaciente cp) {
        Paciente p = cp.getPaciente();
        return new PacienteMembroResponse(cp.getId(), p.getId(), p.getNome(), p.getEmail(),
                p.getAvatar(), cp.getVinculadoEm());
    }

}
