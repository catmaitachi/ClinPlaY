package com.clinplay.api.modules.treatments.dtos;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.treatments.models.Tratamento;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição (o PUT substitui o plano inteiro).
 *
 * <p>{@code pacienteId} é o id da CONTA do paciente. {@code profissionalId} é o
 * responsável: nulo significa "eu" ao criar e "manter" ao editar, e qualquer outro valor
 * exige a permissão de tratamentos.
 */
public record TratamentoRequest(
        @NotNull UUID pacienteId,
        UUID profissionalId,
        @NotBlank @Size(max = Tratamento.NOME_TAMANHO_MAXIMO) String nome,
        @Size(max = 200) String objetivo,
        @Size(max = 1000) String observacoes,
        @NotNull LocalDate inicio,
        LocalDate terminoPrevisto,
        LocalTime lembreteDiario,
        @NotNull Tratamento.Status status,
        @NotNull @Size(max = Tratamento.PRESCRICOES_MAXIMO) List<@NotNull @Valid PrescricaoRequest> prescricoes) {

    public TratamentoRequest {
        nome = nome == null ? null : nome.trim();
        objetivo = objetivo == null || objetivo.isBlank() ? null : objetivo.trim();
        observacoes = observacoes == null || observacoes.isBlank() ? null : observacoes.trim();
    }

    @AssertTrue(message = "O término previsto deve ser igual ou posterior ao início.")
    public boolean isPeriodoValido() {
        return inicio == null || terminoPrevisto == null || !terminoPrevisto.isBefore(inicio);
    }

    /** O mesmo exercício duas vezes no plano é quase sempre engano, e confunde a tela do paciente. */
    @AssertTrue(message = "Cada exercício entra uma vez só no plano.")
    public boolean isExerciciosDistintos() {
        return prescricoes == null || prescricoes.stream()
                .filter(p -> p != null && p.exercicioId() != null)
                .map(PrescricaoRequest::exercicioId).distinct().count()
                == prescricoes.stream().filter(p -> p != null && p.exercicioId() != null).count();
    }

}
