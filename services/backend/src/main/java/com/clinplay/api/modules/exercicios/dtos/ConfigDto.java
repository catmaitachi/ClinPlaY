package com.clinplay.api.modules.exercicios.dtos;

import com.clinplay.api.modules.exercicios.models.ExercicioConfig;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Ver {@link ExercicioConfig}. O mesmo DTO serve o padrão do exercício e a customização da
 * prescrição. Tempos em segundos; zero quando a ação não se aplica ao exercício.
 */
public record ConfigDto(
        @NotNull @Min(1) @Max(20) Integer vezes,
        @NotNull @Min(1) @Max(200) Integer repeticoes,
        @NotNull @DecimalMin("0") @DecimalMax("3600") Double tempoAcao,
        @NotNull @DecimalMin("0") @DecimalMax("3600") Double tempoSub,
        @NotNull @DecimalMin("0") @DecimalMax("3600") Double tempoDescanso,
        @NotNull @DecimalMin("0") @DecimalMax("3600") Double tempoIntervalo) {

    public static ConfigDto de(ExercicioConfig c) {
        return new ConfigDto(c.getVezes(), c.getRepeticoes(), c.getTempoAcao(), c.getTempoSub(),
                c.getTempoDescanso(), c.getTempoIntervalo());
    }

    public ExercicioConfig paraModelo() {
        return new ExercicioConfig(vezes, repeticoes, tempoAcao, tempoSub, tempoDescanso, tempoIntervalo);
    }

}
