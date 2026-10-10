package com.clinplay.api.modules.exercises.dtos;

import com.clinplay.api.modules.exercises.models.ExercicioConfig;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Ver {@link ExercicioConfig}. O mesmo DTO serve o padrão do exercício e o ajuste da prescrição. */
public record ConfigDto(
        @NotNull @Min(1) @Max(20) Integer series,
        @Min(1) @Max(200) Integer repeticoes,
        @Min(1) @Max(3600) Integer tempoSegundos,
        @Size(max = 40) String carga,
        @Min(0) @Max(600) Integer descansoSegundos) {

    public ConfigDto {
        if (carga != null) carga = carga.isBlank() ? null : carga.trim();
    }

    @AssertTrue(message = "Informe as repetições ou o tempo de cada série, um dos dois.")
    public boolean isRepeticoesOuTempo() {
        return (repeticoes == null) != (tempoSegundos == null);
    }

    public static ConfigDto de(ExercicioConfig c) {
        return new ConfigDto(c.getSeries(), c.getRepeticoes(), c.getTempoSegundos(), c.getCarga(),
                c.getDescansoSegundos());
    }

    public ExercicioConfig paraModelo() {
        return new ExercicioConfig(series, repeticoes, tempoSegundos, carga, descansoSegundos);
    }

}
