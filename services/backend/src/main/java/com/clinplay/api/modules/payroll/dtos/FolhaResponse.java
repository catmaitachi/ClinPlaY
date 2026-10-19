package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;

import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Uma folha de pagamento. Serve às duas leituras com um formato só: na LISTA,
 * {@code contracheques} e {@code totais} vêm ausentes; no DETALHE, preenchidos.
 *
 * @param competencia o mês, como {@code AAAA-MM}. O nome por extenso é da tela
 * @param fechada folha fechada é só leitura; a tela usa isto para não oferecer o que o
 *     servidor recusaria
 * @param totais a soma dos contracheques (RF26): o que a clínica paga e deposita no mês
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record FolhaResponse(UUID id, String competencia, boolean fechada, List<ContrachequeResponse> contracheques,
        Totais totais) {

    /**
     * Somados aqui, em {@code BigDecimal}, e não na tela: somar dinheiro em ponto flutuante é
     * a segunda cópia de conta que a folha evita.
     *
     * @param fgts o depósito da clínica, que não sai do líquido de ninguém
     */
    public record Totais(BigDecimal proventos, BigDecimal descontos, BigDecimal liquido, BigDecimal fgts) {

        static Totais de(List<ContrachequeResponse> contracheques) {
            return new Totais(soma(contracheques, ContrachequeResponse::totalProventos),
                    soma(contracheques, ContrachequeResponse::totalDescontos),
                    soma(contracheques, ContrachequeResponse::valorLiquido),
                    soma(contracheques, c -> c.calculo().fgts().valor()));
        }

        private static BigDecimal soma(List<ContrachequeResponse> contracheques,
                Function<ContrachequeResponse, BigDecimal> valor) {
            return contracheques.stream().map(valor).reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
        }

    }

    public static FolhaResponse resumo(FolhaPagamento folha) {
        return new FolhaResponse(folha.getId(), folha.getCompetencia().toString(), folha.isFechada(), null, null);
    }

    public static FolhaResponse detalhe(FolhaPagamento folha, List<ContrachequeResponse> contracheques) {
        return new FolhaResponse(folha.getId(), folha.getCompetencia().toString(), folha.isFechada(), contracheques,
                Totais.de(contracheques));
    }

}
