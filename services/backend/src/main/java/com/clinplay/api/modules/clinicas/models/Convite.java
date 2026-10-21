package com.clinplay.api.modules.clinicas.models;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * Link de convite, no modelo do Discord: quem tem o código e aceita, entra.
 *
 * <p>É a outra porta da clínica, ao lado da solicitação pela tag, e as duas pedem
 * consentimento dos DOIS lados por caminhos diferentes. Na solicitação, a pessoa pede e a
 * clínica aprova; no convite, a clínica oferece e a pessoa aceita. Ninguém entra numa
 * clínica sem ter feito alguma coisa.
 *
 * <p>O convite é para um TIPO de vínculo, não para uma pessoa: o link circula por
 * mensagem, e amarrá-lo a um e-mail o quebraria toda vez que alguém usasse outro endereço.
 * O que o protege é o prazo, o limite de usos e a revogação. E o tipo é conferido contra o
 * papel de quem aceita, então um link de paciente não transforma ninguém em equipe.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "convites")
public class Convite {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @Column(nullable = false, unique = true, length = 16)
    private String codigo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoVinculo tipo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "criado_por_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Usuario criadoPor;

    @Column(nullable = false, updatable = false)
    private Instant criadoEm = Instant.now();

    /** O convite dirigido (D19): só este e-mail, já normalizado, o aceita. */
    @Column(length = 255)
    private String email;

    /** Nulo: não expira. */
    private Instant expiraEm;

    /** Nulo: sem limite de usos. */
    private Integer usosMaximos;

    @Column(nullable = false)
    private int usos;

    private Instant revogadoEm;

    public enum Estado { VALIDO, EXPIRADO, ESGOTADO, REVOGADO }

    /** A ordem importa: revogado ganha de expirado, porque foi uma decisão de alguém. */
    public Estado estado(Instant agora) {
        if (revogadoEm != null) {
            return Estado.REVOGADO;
        }
        if (expiraEm != null && !agora.isBefore(expiraEm)) {
            return Estado.EXPIRADO;
        }
        if (usosMaximos != null && usos >= usosMaximos) {
            return Estado.ESGOTADO;
        }
        return Estado.VALIDO;
    }

}
