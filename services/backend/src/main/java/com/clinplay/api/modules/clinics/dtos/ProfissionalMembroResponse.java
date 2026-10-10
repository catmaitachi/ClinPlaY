package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

/** {@code id} é o do VÍNCULO, que é o que as ações sobre o membro endereçam. */
public record ProfissionalMembroResponse(UUID id, UUID usuarioId, String nome, String email,
        String avatar, String especialidade, String registro, PermissoesDto permissoes,
        Instant vinculadoEm) {

    public static ProfissionalMembroResponse de(ClinProfissional cp) {
        Fisioterapeuta f = cp.getProfissional();
        return new ProfissionalMembroResponse(cp.getId(), f.getId(), f.getNome(), f.getEmail(),
                f.getAvatar(), f.getEspecialidade(), f.getRegistro(),
                PermissoesDto.de(cp.getPermissoes()), cp.getVinculadoEm());
    }

}
