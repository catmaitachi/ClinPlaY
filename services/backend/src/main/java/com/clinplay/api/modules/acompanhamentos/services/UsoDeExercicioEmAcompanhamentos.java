package com.clinplay.api.modules.acompanhamentos.services;

import java.util.UUID;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinicas.services.AcompanhamentosDoVinculo;
import com.clinplay.api.modules.exercicios.services.ContadorDeUso;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;

import lombok.RequiredArgsConstructor;

/** As duas perguntas que os módulos de baixo fazem sobre acompanhamentos (ver as interfaces). */
@Component
@RequiredArgsConstructor
class UsoDeExercicioEmAcompanhamentos implements ContadorDeUso, AcompanhamentosDoVinculo {

    private final AcompanhamentoRepository acompanhamentos;

    @Override
    public long acompanhamentosAtivosCom(UUID exercicioId) {
        return acompanhamentos.ativosComExercicio(exercicioId);
    }

    @Override
    public long doPaciente(UUID clinPacienteId) {
        return acompanhamentos.countByClinPacienteId(clinPacienteId);
    }

    @Override
    public long doProfissional(UUID clinProfissionalId) {
        return acompanhamentos.countByClinProfissionalId(clinProfissionalId);
    }

}
