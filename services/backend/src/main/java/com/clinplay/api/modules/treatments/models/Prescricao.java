package com.clinplay.api.modules.treatments.models;

import java.time.DayOfWeek;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.ExercicioConfig;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Um exercício dentro de um tratamento, com a configuração AJUSTADA para aquele paciente
 * e os dias da semana em que ele deve ser feito.
 *
 * <p>A configuração é copiada do padrão do exercício na hora de prescrever, e a partir
 * daí é independente: mudar o padrão na biblioteca não mexe no plano de quem já está em
 * tratamento, que foi calibrado para uma pessoa específica.
 *
 * <p>Os dias moram numa máscara de bits ({@code 1 << (segunda=0 … domingo=6)}) e não numa
 * tabela à parte: são sete booleanos que sempre andam juntos e nunca são consultados um a
 * um no banco, e uma coleção pediria mais uma tabela e mais uma cascata.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "prescricoes")
public class Prescricao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tratamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Tratamento tratamento;

    /** Cascata: excluir o exercício da biblioteca o tira do plano (a zona de exclusão avisa antes). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercicio_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercicio exercicio;

    @Column(nullable = false)
    private int ordem;

    @Embedded
    private ExercicioConfig config = new ExercicioConfig();

    @Column(nullable = false)
    private int diasSemana;

    @Column(length = 300)
    private String observacao;

    public Set<DayOfWeek> getDias() {
        Set<DayOfWeek> dias = EnumSet.noneOf(DayOfWeek.class);
        for (DayOfWeek dia : DayOfWeek.values()) {
            if ((diasSemana & bit(dia)) != 0) {
                dias.add(dia);
            }
        }
        return dias;
    }

    public void setDias(Set<DayOfWeek> dias) {
        int mascara = 0;
        for (DayOfWeek dia : dias) {
            mascara |= bit(dia);
        }
        diasSemana = mascara;
    }

    private static int bit(DayOfWeek dia) {
        return 1 << (dia.getValue() - 1);
    }

}
