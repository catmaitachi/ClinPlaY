package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

/**
 * Quantos acompanhamentos dependem de um vínculo, para a saída da clínica esperar por eles
 * (ver {@code ClinicaErros.pacienteComAcompanhamentos}).
 *
 * <p>Interface aqui e implementação no módulo de acompanhamentos, como
 * {@link ResponsavelPorSolicitacao}: acompanhamentos depende de clínicas, e a volta criaria um
 * ciclo entre os módulos.
 */
public interface AcompanhamentosDoVinculo {

    long doPaciente(UUID clinPacienteId);

    long doProfissional(UUID clinProfissionalId);

}
