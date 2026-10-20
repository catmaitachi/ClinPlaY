package com.clinplay.api.modules.acompanhamentos.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O {@code Lembrete} do diagrama: um por acompanhamento ({@code acompanhamento_id} é chave
 * primária e estrangeira), dizendo do que o paciente quer ser lembrado. {@code sequencia}
 * é o aviso de que a sequência de dias vai quebrar; {@code exercicios}, o aviso dos
 * exercícios do dia. O envio depende do sistema de notificações, que ainda não existe.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "lembretes")
public class Lembrete {

    @Id
    private UUID acompanhamentoId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhamento_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Acompanhamento acompanhamento;

    @Column(nullable = false)
    private boolean sequencia = true;

    @Column(nullable = false)
    private boolean exercicios = true;

    public Lembrete(Acompanhamento acompanhamento, boolean sequencia, boolean exercicios) {
        this.acompanhamento = acompanhamento;
        this.sequencia = sequencia;
        this.exercicios = exercicios;
    }

}
