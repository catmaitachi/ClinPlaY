package com.clinplay.api.modules.pagamentos.services;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.clinplay.api.modules.pagamentos.errors.PagamentoErros;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.CredencialRecusada;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.Credenciais;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;
import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.SituacaoConta;
import com.clinplay.api.modules.pagamentos.repositories.ContaDeRecebimentoRepository;
import com.clinplay.api.modules.pagamentos.services.CifraDeTokens.TokenIlegivel;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * O único lugar que decifra um token, e o único que o renova.
 *
 * <p>O token do Mercado Pago vale 180 dias. Ele é renovado com 7 dias de antecedência, no
 * primeiro uso dentro dessa janela: uma clínica que cobra uma vez por mês ainda passa por
 * ela. Uma que fique seis meses sem cobrar perde o token e reconecta, e é o que a
 * documentação manda ("passado esse período é preciso reconfigurar todo o fluxo").
 *
 * <p><b>Revogar exige o Mercado Pago dizer não.</b> Rede instável na renovação não revoga
 * nada: se o token atual ainda vale, ele segue em uso, e a próxima chamada tenta de novo.
 *
 * <p>Precisa de transação aberta (a renovação trava a linha da conta). A marca de revogada
 * só fica gravada se a operação de quem chamou for confirmada; quando ela é desfeita, a
 * próxima tentativa simplesmente descobre a recusa outra vez.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CredenciaisDaConta {

    static final Duration ANTECEDENCIA = Duration.ofDays(7);

    private final ContaDeRecebimentoRepository contas;
    private final GatewayDePagamento gateway;
    private final CifraDeTokens cifra;
    private final Clock relogio;
    private final EntityManager entidades;

    /** Há o que é preciso para falar com o Mercado Pago? Sem isso, nenhuma clínica conecta nem cobra. */
    public boolean disponiveis() {
        return gateway.configurado() && cifra.configurada();
    }

    public void exigirDisponiveis() {
        if (!disponiveis()) {
            throw PagamentoErros.pagamentosIndisponiveis();
        }
    }

    /**
     * O token de acesso da conta, renovado se estiver perto de vencer. Vazio quando a conta não
     * serve mais: desconectada, revogada, ou com o token ilegível. Quem chama decide o erro,
     * porque ele depende do que se tentava fazer.
     */
    public Optional<String> accessToken(ContaDeRecebimento conta) {
        exigirDisponiveis();
        if (!conta.isAprovada() || conta.accessTokenCifrado() == null) {
            return Optional.empty();
        }
        Instant agora = relogio.instant();
        if (!precisaRenovar(conta, agora)) {
            return decifrado(conta, conta.accessTokenCifrado(), agora);
        }

        ContaDeRecebimento travada = travarERecarregar(conta);
        if (!travada.isAprovada() || travada.accessTokenCifrado() == null) {
            return Optional.empty();
        }
        if (!precisaRenovar(travada, agora)) {
            return decifrado(travada, travada.accessTokenCifrado(), agora);
        }
        try {
            Credenciais novas = gateway.renovar(cifra.decifrar(travada.refreshTokenCifrado()));
            aplicar(travada, novas);
            return Optional.of(novas.accessToken());
        } catch (CredencialRecusada | TokenIlegivel e) {
            log.warn("Conta de recebimento {} da clínica {} perdeu a credencial: {}", travada.getId(),
                    travada.getClinica().getId(), e.getMessage());
            travada.encerrar(SituacaoConta.REVOGADA, agora);
            return Optional.empty();
        } catch (GatewayIndisponivel e) {
            if (travada.getTokenExpiraEm() != null && agora.isBefore(travada.getTokenExpiraEm())) {
                return decifrado(travada, travada.accessTokenCifrado(), agora);
            }
            throw e;
        }
    }

    /** Grava credenciais novas, sempre cifradas. O token de atualização antigo deixa de existir. */
    public void aplicar(ContaDeRecebimento conta, Credenciais credenciais) {
        conta.setAccessTokenCifrado(cifra.cifrar(credenciais.accessToken()));
        conta.setRefreshTokenCifrado(credenciais.refreshToken() == null ? null : cifra.cifrar(credenciais.refreshToken()));
        conta.setTokenExpiraEm(credenciais.expiraEm());
        conta.setModoTeste(credenciais.modoTeste());
    }

    private Optional<String> decifrado(ContaDeRecebimento conta, String cifrado, Instant agora) {
        try {
            return Optional.of(cifra.decifrar(cifrado));
        } catch (TokenIlegivel e) {
            log.warn("Token da conta de recebimento {} ilegível (a chave de cifra mudou?). A conta pede reconexão.", conta.getId());
            conta.encerrar(SituacaoConta.REVOGADA, agora);
            return Optional.empty();
        }
    }

    /**
     * Trava a linha E relê o estado dela. As duas metades são necessárias: uma consulta com
     * lock devolve a instância que já está na sessão SEM recarregá-la, e se outra requisição
     * renovou enquanto esta esperava o lock, o {@code refresh_token} na memória seria o
     * antigo, já trocado pelo Mercado Pago. A renovação levaria {@code invalid_grant} e
     * revogaria uma conta válida, que é justamente o que o lock existe para impedir.
     */
    private ContaDeRecebimento travarERecarregar(ContaDeRecebimento conta) {
        if (entidades.contains(conta)) {
            entidades.refresh(conta, LockModeType.PESSIMISTIC_WRITE);
            return conta;
        }
        return contas.paraAtualizar(conta.getId()).orElse(conta);
    }

    private static boolean precisaRenovar(ContaDeRecebimento conta, Instant agora) {
        return conta.getTokenExpiraEm() == null || !agora.plus(ANTECEDENCIA).isBefore(conta.getTokenExpiraEm());
    }

}
