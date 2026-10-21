package com.clinplay.api.modules.pagamentos.gateway;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * O que o módulo de pagamentos pede a um gateway, sem saber qual é.
 *
 * <p>É a porta {@code GatewayDePagamento} do plano mestre, implementada pelo Mercado Pago
 * ({@code MercadoPagoGateway}). Trocar de gateway é escrever outra implementação; as
 * regras (prazo, idempotência, quem reembolsa, para onde vai o dinheiro) moram no
 * {@code PagamentoService} e não mudam.
 *
 * <p><b>Toda operação de cobrança recebe a credencial da CLÍNICA</b>, e não uma do ClinPlaY:
 * é ela que faz a cobrança ser da clínica e o dinheiro cair na conta dela (PAG-03).
 *
 * <p>Falha de rede ou do gateway sai como {@link GatewayIndisponivel}; credencial recusada,
 * como {@link CredencialRecusada}. As duas pedem acompanhamentos diferentes: a primeira se
 * tenta de novo, a segunda pede que o responsável reconecte a conta.
 */
public interface GatewayDePagamento {

    /** Há credencial do aplicativo para falar com o gateway? Sem ela, nenhuma clínica conecta. */
    boolean configurado();

    /** Credencial de teste: nenhum dinheiro circula. */
    boolean modoTeste();

    /** Para onde mandar o responsável autorizar o ClinPlaY na conta dele. */
    String urlDeAutorizacao(String estado);

    Credenciais trocarCodigo(String codigo);

    /** O token de atualização ROTACIONA: o que volta substitui o que foi enviado. */
    Credenciais renovar(String refreshToken);

    Preferencia criarPreferencia(String accessToken, PedidoDeCobranca pedido);

    /** Fecha a página de pagamento: depois disto, ninguém paga por ela. */
    void encerrarPreferencia(String accessToken, String preferenciaId);

    /** O pagamento como o gateway o vê AGORA. É a fonte da verdade; o aviso só diz que algo mudou. */
    PagamentoNoGateway consultar(String accessToken, String idPagamento);

    /**
     * TODOS os pagamentos de uma cobrança, procurados pela referência nossa: os aprovados
     * primeiro, do mais antigo ao mais novo, e depois o resto. Serve ao retorno do paciente,
     * ao "já paguei" e ao expirador, que não recebem o id do pagamento.
     *
     * <p>Todos, e não "o melhor": a mesma página aceita mais de um pagamento, e o segundo é
     * dinheiro que a clínica precisa devolver. Escolher um só o faria sumir.
     */
    List<PagamentoNoGateway> pagamentosDaReferencia(String accessToken, String referencia);

    /** Reembolso integral (PAG-Q6). A chave torna o pedido repetido inofensivo no próprio gateway. */
    void reembolsar(String accessToken, String idPagamento, String chaveDeIdempotencia);

    record Credenciais(String accessToken, String refreshToken, long idUsuario, Instant expiraEm, boolean modoTeste) {

        /** Nunca imprime os tokens, nem por acidente num log. */
        @Override
        public String toString() {
            return "Credenciais[idUsuario=" + idUsuario + ", expiraEm=" + expiraEm + ", modoTeste=" + modoTeste + "]";
        }

    }

    /**
     * Uma cobrança única (PAG-Q5). {@code referencia} é o id do nosso pagamento e volta em
     * todo aviso; {@code urlNotificacao} pode ser nula, e então só o retorno do paciente e o
     * expirador descobrem o resultado.
     */
    record PedidoDeCobranca(String referencia, String titulo, BigDecimal valor, Instant expiraEm,
            String urlNotificacao, String urlRetorno) {
    }

    record Preferencia(String id, String link) {
    }

    /**
     * {@code status} é o do gateway, cru ({@code approved}, {@code pending}, {@code refunded}…);
     * quem o traduz é o serviço. {@code idRecebedor} é a conta que recebeu, para conferir o
     * destino do dinheiro (PAG-A06).
     */
    record PagamentoNoGateway(String id, String status, String referencia, BigDecimal valor, Long idRecebedor,
            String tipo, String metodo, Instant aprovadoEm) {
    }

    /** Rede, tempo esgotado ou erro do gateway. Tentar de novo resolve. */
    class GatewayIndisponivel extends RuntimeException {
        public GatewayIndisponivel(String mensagem, Throwable causa) {
            super(mensagem, causa);
        }
    }

    /** O gateway recusou a credencial: código inválido, token revogado ou vencido. Tentar de novo não resolve. */
    class CredencialRecusada extends RuntimeException {
        public CredencialRecusada(String mensagem) {
            super(mensagem);
        }
    }

}
