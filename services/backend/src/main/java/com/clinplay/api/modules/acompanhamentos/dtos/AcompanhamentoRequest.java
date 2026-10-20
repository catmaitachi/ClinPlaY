package com.clinplay.api.modules.acompanhamentos.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição (o PUT substitui o plano inteiro), nos campos do diagrama que o
 * profissional mantém. {@code progressao}, {@code sequencia} e {@code ultimaAcao} não
 * entram: são da execução pelo paciente, e finalizar tem endpoint próprio.
 *
 * <p>{@code pacienteId} e {@code profissionalId} são ids de CONTA. {@code profissionalId}
 * nulo significa "eu" ao criar e "manter" ao editar; outro valor exige a permissão de
 * acompanhamentos.
 */
public record AcompanhamentoRequest(
        @NotNull UUID pacienteId,
        UUID profissionalId,
        @NotNull LocalDate inicio,
        @Size(max = Acompanhamento.DESCRICAO_TAMANHO_MAXIMO) String descricao,
        @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal valor,
        LocalDate dataRetorno,
        @NotNull @Valid LembreteDto lembrete,
        @NotNull @Size(max = Acompanhamento.PRESCRICOES_MAXIMO) List<@NotNull @Valid PrescricaoRequest> prescricoes) {

    public AcompanhamentoRequest {
        descricao = descricao == null || descricao.isBlank() ? null : descricao.trim();
    }

    @AssertTrue(message = "A data de retorno deve ser igual ou posterior ao início.")
    public boolean isRetornoValido() {
        return inicio == null || dataRetorno == null || !dataRetorno.isBefore(inicio);
    }

    /** O par (acompanhamento, exercício) é único no modelo de dados. */
    @AssertTrue(message = "Cada exercício entra uma vez só no plano.")
    public boolean isExerciciosDistintos() {
        if (prescricoes == null) return true;
        List<UUID> ids = prescricoes.stream().filter(p -> p != null && p.exercicioId() != null)
                .map(PrescricaoRequest::exercicioId).toList();
        return ids.stream().distinct().count() == ids.size();
    }

}
