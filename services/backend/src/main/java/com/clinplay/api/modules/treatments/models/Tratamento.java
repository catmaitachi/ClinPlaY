package com.clinplay.api.modules.treatments.models;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Tratamento de um paciente numa clínica (RF13).
 *
 * <p>Aponta para o paciente e para a clínica, e não para o vínculo {@code ClinPaciente}
 * (ver o porquê em {@code ClinPaciente}): o tratamento sobrevive ao paciente sair da
 * clínica. A regra "só se atende paciente da mesma clínica" é conferida pelo serviço ao
 * criar e ao editar.
 *
 * <p>O responsável é o profissional, e não o vínculo dele, pelo mesmo motivo: quem sai da
 * equipe não leva os tratamentos que conduziu. Ele fica como responsável até alguém com a
 * permissão de tratamentos passá-los adiante; só a exclusão da conta o apaga
 * ({@code SET_NULL}).
 *
 * <p>Os campos de execução do diagrama ({@code progressao}, {@code sequencia},
 * {@code ultimaAcao}) chegam com a tela do paciente (RF08 e RF09), e os de valor e
 * retorno, com os casos de uso deles.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "tratamentos")
public class Tratamento {

    public static final int NOME_TAMANHO_MAXIMO = 120;
    public static final int PRESCRICOES_MAXIMO = 30;

    public enum Status { ATIVO, PAUSADO, CONCLUIDO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paciente_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profissional_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Fisioterapeuta profissional;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    @Column(length = 200)
    private String objetivo;

    @Column(length = 1000)
    private String observacoes;

    @Column(nullable = false)
    private LocalDate inicio;

    private LocalDate terminoPrevisto;

    /**
     * Só o horário guardado. O envio do lembrete depende do sistema de notificações, que
     * ainda não existe; guardar agora evita reeditar todo tratamento quando ele chegar.
     */
    private LocalTime lembreteDiario;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.ATIVO;

    @OneToMany(mappedBy = "tratamento", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordem")
    @BatchSize(size = 50)
    private List<Prescricao> prescricoes = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private Instant criadoEm = Instant.now();

    @Column(nullable = false)
    private Instant atualizadoEm = Instant.now();

}
