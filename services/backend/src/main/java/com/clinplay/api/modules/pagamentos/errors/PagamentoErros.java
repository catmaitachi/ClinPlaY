package com.clinplay.api.modules.pagamentos.errors;

import org.springframework.http.HttpStatus;

import com.clinplay.api.modules.shared.errors.ApiException;

/** Os erros do módulo de pagamentos. O cliente traduz pelo CÓDIGO, nunca pelo texto. */
public final class PagamentoErros {

    private PagamentoErros() {
    }

    /** Sem credencial do aplicativo ou sem chave de cifra: nenhuma clínica consegue conectar. */
    public static ApiException pagamentosIndisponiveis() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAGAMENTOS_INDISPONIVEIS",
                "Os pagamentos não estão configurados neste ambiente. Contate o responsável pelo sistema.");
    }

    /** PAG-A02: preço sem conta aprovada não tem para onde ir. */
    public static ApiException contaDeRecebimentoAusente() {
        return new ApiException(HttpStatus.CONFLICT, "CONTA_DE_RECEBIMENTO_AUSENTE",
                "A clínica ainda não conectou uma conta do Mercado Pago para receber. Sem ela, não há como cobrar.");
    }

    public static ApiException gatewayIndisponivel() {
        return new ApiException(HttpStatus.BAD_GATEWAY, "GATEWAY_INDISPONIVEL",
                "O Mercado Pago não respondeu agora. Tente novamente em instantes.");
    }

    /** O estado venceu, foi adulterado, é de outra pessoa ou de outra clínica; ou o Mercado Pago recusou o código. */
    public static ApiException autorizacaoInvalida() {
        return new ApiException(HttpStatus.BAD_REQUEST, "AUTORIZACAO_INVALIDA",
                "A autorização no Mercado Pago não pôde ser concluída. Comece a conexão de novo.");
    }

    /** Trocar ou desconectar a conta com cobrança aberta deixaria a cobrança sem quem a acompanhe. */
    public static ApiException cobrancaPendente() {
        return new ApiException(HttpStatus.CONFLICT, "COBRANCA_PENDENTE",
                "Há cobranças aguardando pagamento nesta conta. Espere que sejam pagas ou expirem antes de trocá-la.");
    }

    public static ApiException semCobrancaPendente() {
        return new ApiException(HttpStatus.CONFLICT, "SEM_COBRANCA_PENDENTE",
                "Este acompanhamento não tem cobrança aguardando pagamento.");
    }

    /** PAG-Q6: o que nunca passou pela plataforma não volta por ela. */
    public static ApiException semReembolsoPelaPlataforma() {
        return new ApiException(HttpStatus.CONFLICT, "SEM_REEMBOLSO_PELA_PLATAFORMA",
                "Pagamento recebido fora da plataforma não tem reembolso por aqui. Devolva pelo mesmo caminho em que recebeu.");
    }

    public static ApiException semPagamentoParaReembolsar() {
        return new ApiException(HttpStatus.CONFLICT, "SEM_PAGAMENTO_PARA_REEMBOLSAR",
                "Não há pagamento confirmado neste acompanhamento para reembolsar.");
    }

    public static ApiException pagamentoJaReembolsado() {
        return new ApiException(HttpStatus.CONFLICT, "PAGAMENTO_JA_REEMBOLSADO",
                "Este pagamento já foi reembolsado.");
    }

    /** O pagamento caiu numa conta que não está mais conectada: só o dono dela pode devolver. */
    public static ApiException contaDesconectada() {
        return new ApiException(HttpStatus.CONFLICT, "CONTA_DESCONECTADA",
                "O pagamento foi recebido numa conta do Mercado Pago que não está mais conectada. Reembolse pelo painel do Mercado Pago dela.");
    }

    public static ApiException pagamentoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "PAGAMENTO_NAO_ENCONTRADO", "Pagamento não encontrado.");
    }

}
