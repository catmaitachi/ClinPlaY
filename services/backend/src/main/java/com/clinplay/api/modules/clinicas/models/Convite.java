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
 * O convite da clínica: um link com código, enviado pelo sistema para o contato da pessoa
 * (CLI-L1, 22/10/2026). A clínica oferece e a pessoa aceita, na página do convite; ninguém
 * entra numa clínica sem ter feito alguma coisa (R4).
 *
 * <p>O convite de paciente aponta para o paciente da clínica sem conta que ele vai ligar à
 * conta de quem aceitar ({@link #clinPaciente}); o de profissional leva só nome e contato. O
 * tipo é conferido contra o papel de quem aceita, então um link de paciente não transforma
 * ninguém em equipe. O que protege o link é o prazo, o uso único e a revogação.
 *
 * <p>O envio sai depois do commit, pelo serviço de mensagens, e o resultado fica aqui
 * ({@link #enviadoEm}, {@link #envio}): uma falha não desfaz o convite, e a tela oferece
 * reenviar e copiar o link.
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

    /** O paciente sem conta que este convite liga à conta de quem aceitar. Nulo no de profissional. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clin_paciente_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinPaciente clinPaciente;

    /** Como quem convidou chamou a pessoa. */
    @Column(length = 120)
    private String nome;

    /** Para onde o link é enviado, já normalizado. Pelo menos um dos dois. */
    @Column(length = 255)
    private String email;

    @Column(length = 20)
    private String telefone;

    /** O último envio que saiu por algum canal; nulo se nenhum saiu ainda. */
    private Instant enviadoEm;

    /** O resumo do último envio: os canais que saíram, ou a falha. */
    @Column(length = 300)
    private String envio;

    private Instant aceitoEm;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aceito_por_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Usuario aceitoPor;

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
