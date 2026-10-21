package com.clinplay.api.modules.pagamentos.controllers;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.pagamentos.dtos.AutorizacaoResponse;
import com.clinplay.api.modules.pagamentos.dtos.ConexaoRequest;
import com.clinplay.api.modules.pagamentos.dtos.ConexaoResponse;
import com.clinplay.api.modules.pagamentos.dtos.ContaResponse;
import com.clinplay.api.modules.pagamentos.services.ContaDeRecebimentoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * A conta do Mercado Pago em que a clínica recebe.
 *
 * <p>A conclusão da conexão não leva a clínica no caminho: o Mercado Pago devolve para UMA
 * URL fixa (a que está cadastrada no aplicativo), e quem diz de qual clínica é a conexão é
 * o estado assinado, não a URL.
 */
@RestController
@RequiredArgsConstructor
public class ContaDeRecebimentoController {

    private final ContaDeRecebimentoService contas;

    @GetMapping("/api/clinicas/{clinicaId}/conta-de-recebimento")
    ContaResponse situacao(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return contas.situacao(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/clinicas/{clinicaId}/conta-de-recebimento/autorizacao")
    AutorizacaoResponse iniciar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return contas.iniciar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @DeleteMapping("/api/clinicas/{clinicaId}/conta-de-recebimento")
    ContaResponse desconectar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return contas.desconectar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/pagamentos/mercadopago/conexao")
    ConexaoResponse concluir(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ConexaoRequest pedido) {
        return contas.concluir(UsuarioAutenticado.id(jwt), pedido.codigo(), pedido.estado());
    }

}
