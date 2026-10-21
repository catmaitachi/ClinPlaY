package com.clinplay.api.modules.pagamentos.models;

/**
 * Como o paciente pagou. Pix e cartão são os da spec (PAG-Q3); a página do Mercado Pago
 * exclui boleto e lotérica.
 *
 * <p>{@code SALDO_MERCADO_PAGO} existe porque a página aceita saldo em conta e a
 * documentação do Mercado Pago não garante que ele possa ser excluído. Registrar o que de
 * fato aconteceu é melhor que forçar um rótulo errado: chamar saldo de "Pix" esconderia do
 * responsável como o dinheiro chegou.
 *
 * <p>{@code FORA_DA_PLATAFORMA} é o "recebido por fora" (PAG-Q8), que nunca passou pelo
 * gateway e por isso não tem reembolso pela plataforma.
 */
public enum MetodoPagamento {
    PIX, CARTAO, SALDO_MERCADO_PAGO, FORA_DA_PLATAFORMA;

    /**
     * O método a partir do que o Mercado Pago diz do pagamento. {@code payment_type_id}
     * separa as famílias; Pix chega como transferência bancária ({@code bank_transfer}) com
     * {@code payment_method_id = pix}. Desconhecido vira nulo: melhor "não informado" que um
     * método inventado.
     */
    public static MetodoPagamento doMercadoPago(String tipo, String metodo) {
        if ("pix".equalsIgnoreCase(metodo) || "bank_transfer".equalsIgnoreCase(tipo)) {
            return PIX;
        }
        if (tipo != null && tipo.toLowerCase().endsWith("_card")) {
            return CARTAO;
        }
        if ("account_money".equalsIgnoreCase(tipo)) {
            return SALDO_MERCADO_PAGO;
        }
        return null;
    }
}
