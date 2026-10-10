package com.clinplay.api.modules.exercises.models;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Séries, repetições (ou tempo), carga e descanso. É o "ExercicioConfig" do diagrama, e
 * aparece em dois lugares com o mesmo formato: como PADRÃO no exercício da biblioteca, e
 * como prescrição AJUSTADA em cada tratamento. Mesma classe nos dois, para o ajuste nunca
 * ter um campo que o padrão não tem.
 *
 * <p>Repetições e tempo são alternativos: "3 × 12" conta movimentos, "4 × 30s" segura uma
 * posição (isometria). Exatamente um dos dois vem preenchido, e quem garante é o DTO.
 *
 * <p>A carga é texto ("1 kg", "faixa leve"): no protótipo ela é tanto peso quanto
 * equipamento, e forçar número perderia o segundo caso.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class ExercicioConfig {

    @Column(nullable = false)
    private int series;

    private Integer repeticoes;

    private Integer tempoSegundos;

    @Column(length = 40)
    private String carga;

    private Integer descansoSegundos;

    public ExercicioConfig copia() {
        return new ExercicioConfig(series, repeticoes, tempoSegundos, carga, descansoSegundos);
    }

}
