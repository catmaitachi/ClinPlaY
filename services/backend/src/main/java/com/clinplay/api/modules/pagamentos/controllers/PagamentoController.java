package com.clinplay.api.modules.pagamentos.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.pagamentos.dtos.MeuPagamentoResponse;
import com.clinplay.api.modules.pagamentos.dtos.PagamentoResponse;
import com.clinplay.api.modules.pagamentos.services.PagamentoService;
import com.clinplay.api.modules.shared.dtos.Pagina;

import lombok.RequiredArgsConstructor;

/**
 * Os pagamentos, vistos por cada um (spec, "Outras regras"): o paciente vê os próprios, o
 * responsável vê os da clínica, o profissional vê a situação do pagamento dos acompanhamentos
 * dele.
 *
 * <p>Acompanhamento sem cobrança responde 204, e não 404: o acompanhamento existe, só não tem preço.
 */
@RestController
@RequiredArgsConstructor
public class PagamentoController {

    private final PagamentoService pagamentos;

    /* ---- A clínica ---- */

    @GetMapping("/api/clinicas/{clinicaId}/pagamentos")
    Pagina<PagamentoResponse> daClinica(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "20") int porPagina) {
        return pagamentos.daClinica(clinicaId, UsuarioAutenticado.id(jwt), pagina, porPagina);
    }

    /** O paciente dele recebe o pagamento dele; o profissional que o vê, o da clínica. */
    @GetMapping("/api/acompanhamentos/{acompanhamentoId}/pagamento")
    ResponseEntity<Object> doAcompanhamento(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID acompanhamentoId) {
        return pagamentos.doAcompanhamento(UsuarioAutenticado.id(jwt), acompanhamentoId)
                .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    /** "Pagar" (PAG-A11): cria a cobrança, ou devolve a que está aberta. Só o paciente dele. */
    @PostMapping("/api/acompanhamentos/{acompanhamentoId}/pagamento")
    MeuPagamentoResponse pagar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID acompanhamentoId) {
        return pagamentos.pagar(UsuarioAutenticado.id(jwt), acompanhamentoId);
    }

    @PostMapping("/api/acompanhamentos/{acompanhamentoId}/pagamento/recebido-por-fora")
    PagamentoResponse recebidoPorFora(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID acompanhamentoId) {
        return pagamentos.recebidoPorFora(UsuarioAutenticado.id(jwt), acompanhamentoId);
    }

    @PostMapping("/api/acompanhamentos/{acompanhamentoId}/pagamento/reembolso")
    PagamentoResponse reembolsar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID acompanhamentoId) {
        return pagamentos.reembolsar(UsuarioAutenticado.id(jwt), acompanhamentoId);
    }

    /* ---- O paciente ---- */

    @GetMapping("/api/me/pagamentos")
    List<MeuPagamentoResponse> meus(@AuthenticationPrincipal Jwt jwt) {
        return pagamentos.meus(UsuarioAutenticado.id(jwt));
    }

    /** A volta da página do Mercado Pago: confere o resultado lá, e não na URL de retorno. */
    @PostMapping("/api/pagamentos/{pagamentoId}/conciliacao")
    MeuPagamentoResponse conciliar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID pagamentoId) {
        return pagamentos.conciliarNoRetorno(UsuarioAutenticado.id(jwt), pagamentoId);
    }

}
