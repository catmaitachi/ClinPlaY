package com.clinplay.api.modules.notificacoes.dtos;

import java.util.List;

/**
 * O contrato de {@code GET/PUT /api/me/notificacoes} (NOT-03), o mesmo de
 * {@code features/notificacoes/types.ts} e da demo.
 */
public final class LembretesDtos {

    private LembretesDtos() {
    }

    /**
     * A preferência geral e uma linha por clínica em que a pessoa é paciente hoje.
     * {@code horario} vem sempre, "09:00" quando nunca foi escolhido (NOT-Q3);
     * {@code fuso} é nulo até o aparelho mandar o dele.
     */
    public record Lembretes(boolean ligados, String horario, String fuso, List<LembreteDaClinica> clinicas) {
    }

    public record LembreteDaClinica(String clinicaId, String nome, boolean ligados) {
    }

    /** Campo nulo fica como está; as clínicas que não vierem também. */
    public record PedidoDeLembretes(Boolean ligados, String horario, String fuso, List<PedidoDaClinica> clinicas) {
    }

    public record PedidoDaClinica(String clinicaId, Boolean ligados) {
    }

}
