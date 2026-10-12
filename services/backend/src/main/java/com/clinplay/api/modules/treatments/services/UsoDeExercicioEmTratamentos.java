package com.clinplay.api.modules.treatments.services;

import java.util.UUID;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinics.services.TratamentosDoVinculo;
import com.clinplay.api.modules.exercises.services.ContadorDeUso;
import com.clinplay.api.modules.treatments.repositories.TratamentoRepository;

import lombok.RequiredArgsConstructor;

/** As duas perguntas que os módulos de baixo fazem sobre tratamentos (ver as interfaces). */
@Component
@RequiredArgsConstructor
class UsoDeExercicioEmTratamentos implements ContadorDeUso, TratamentosDoVinculo {

    private final TratamentoRepository tratamentos;

    @Override
    public long tratamentosAtivosCom(UUID exercicioId) {
        return tratamentos.ativosComExercicio(exercicioId);
    }

    @Override
    public long doPaciente(UUID clinPacienteId) {
        return tratamentos.countByClinPacienteId(clinPacienteId);
    }

    @Override
    public long doProfissional(UUID clinProfissionalId) {
        return tratamentos.countByClinProfissionalId(clinProfissionalId);
    }

}
