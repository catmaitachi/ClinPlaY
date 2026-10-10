package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;

import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.TipoVinculo;

/**
 * Uma clínica do ponto de vista de quem pergunta: com que vínculo e, se for da equipe,
 * com quais permissões. É o que a tela usa para decidir quais botões existem; a decisão
 * de verdade continua no servidor, a cada requisição.
 */
public record MinhaClinicaResponse(ClinicaResponse clinica, TipoVinculo vinculo,
        PermissoesDto permissoes, Instant vinculadoEm) {

    public static MinhaClinicaResponse de(ClinProfissional cp) {
        return new MinhaClinicaResponse(ClinicaResponse.de(cp.getClinica()), TipoVinculo.PROFISSIONAL,
                PermissoesDto.de(cp.getPermissoes()), cp.getVinculadoEm());
    }

    public static MinhaClinicaResponse de(ClinPaciente cp) {
        return new MinhaClinicaResponse(ClinicaResponse.de(cp.getClinica()), TipoVinculo.PACIENTE,
                null, cp.getVinculadoEm());
    }

}
