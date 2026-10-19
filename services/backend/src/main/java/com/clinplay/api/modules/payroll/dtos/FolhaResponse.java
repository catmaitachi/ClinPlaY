package com.clinplay.api.modules.payroll.dtos;

import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Uma folha de pagamento. Serve às duas leituras com um formato só: na LISTA,
 * {@code contracheques} vem ausente; no DETALHE, preenchido.
 *
 * @param competencia o mês, como {@code AAAA-MM}. O nome por extenso é da tela
 * @param fechada folha fechada é só leitura; a tela usa isto para não oferecer o que o
 *     servidor recusaria
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record FolhaResponse(UUID id, String competencia, boolean fechada, List<ContrachequeResponse> contracheques) {

    public static FolhaResponse resumo(FolhaPagamento folha) {
        return new FolhaResponse(folha.getId(), folha.getCompetencia().toString(), folha.isFechada(), null);
    }

    public static FolhaResponse detalhe(FolhaPagamento folha, List<ContrachequeResponse> contracheques) {
        return new FolhaResponse(folha.getId(), folha.getCompetencia().toString(), folha.isFechada(), contracheques);
    }

}
