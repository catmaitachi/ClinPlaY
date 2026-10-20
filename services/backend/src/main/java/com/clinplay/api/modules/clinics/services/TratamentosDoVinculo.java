package com.clinplay.api.modules.clinics.services;

import java.util.UUID;

/**
 * Quantos tratamentos dependem de um vínculo, para a saída da clínica esperar por eles
 * (ver {@code ClinicaErros.pacienteComTratamentos}).
 *
 * <p>Interface aqui e implementação no módulo de tratamentos, como
 * {@link ResponsavelPorSolicitacao}: tratamentos depende de clínicas, e a volta criaria um
 * ciclo entre os módulos.
 */
public interface TratamentosDoVinculo {

    long doPaciente(UUID clinPacienteId);

    long doProfissional(UUID clinProfissionalId);

}
