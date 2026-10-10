package com.clinplay.api.modules.treatments.services;

import java.util.UUID;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.exercises.services.ContadorDeUso;
import com.clinplay.api.modules.treatments.repositories.TratamentoRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
class UsoDeExercicioEmTratamentos implements ContadorDeUso {

    private final TratamentoRepository tratamentos;

    @Override
    public long tratamentosAtivosCom(UUID exercicioId) {
        return tratamentos.ativosComExercicio(exercicioId);
    }

}
