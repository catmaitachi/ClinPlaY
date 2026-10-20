package com.clinplay.api.modules.exercicios.models;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O {@code ExercicioConfig} do diagrama de classes. Aparece em dois lugares com o mesmo
 * formato: como PADRÃO no exercício ({@code padrao_*} no modelo de dados) e como
 * CUSTOMIZAÇÃO em cada prescrição ({@code custom_*}). Mesma classe nos dois, para o
 * ajuste nunca ter um campo que o padrão não tem.
 *
 * <p>Significado, combinado com o grupo em 12/10/2026:
 * <ul>
 *   <li>{@code vezes}: número de séries;</li>
 *   <li>{@code repeticoes}: repetições por série;</li>
 *   <li>{@code tempoAcao} e {@code tempoSub}: tempos, em segundos, de duas ações do
 *       exercício que o fisioterapeuta configura (por exemplo, ação = contrair,
 *       subação = relaxar);</li>
 *   <li>{@code tempoDescanso}: descanso entre repetições, em segundos;</li>
 *   <li>{@code tempoIntervalo}: descanso entre séries, em segundos.</li>
 * </ul>
 *
 * <p>Os nomes das colunas vêm de quem embute ({@code @AttributeOverrides}), para baterem
 * com o modelo de dados.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class ExercicioConfig {

    @Column(nullable = false)
    private int vezes;

    @Column(nullable = false)
    private int repeticoes;

    @Column(nullable = false)
    private double tempoAcao;

    @Column(nullable = false)
    private double tempoSub;

    @Column(nullable = false)
    private double tempoDescanso;

    @Column(nullable = false)
    private double tempoIntervalo;

    public ExercicioConfig copia() {
        return new ExercicioConfig(vezes, repeticoes, tempoAcao, tempoSub, tempoDescanso, tempoIntervalo);
    }

}
