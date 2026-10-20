package com.clinplay.api.modules.clinicas.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.ConvitePublicoResponse;
import com.clinplay.api.modules.clinicas.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinicas.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinicas.dtos.SolicitarVinculoRequest;
import com.clinplay.api.modules.clinicas.services.ConviteService;
import com.clinplay.api.modules.clinicas.services.SolicitacaoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * As duas portas de entrada, do lado de quem QUER entrar: pedir pela tag (RF06) e aceitar
 * um convite. Não recebem {@code clinicaId} porque quem chama ainda não é da clínica.
 */
@RestController
@RequiredArgsConstructor
public class VinculoController {

    private final SolicitacaoService solicitacoes;
    private final ConviteService convites;

    @PostMapping("/api/vinculos/solicitacoes")
    @ResponseStatus(HttpStatus.CREATED)
    SolicitacaoResponse solicitar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SolicitarVinculoRequest requisicao) {
        return solicitacoes.solicitarVinculo(UsuarioAutenticado.id(jwt), requisicao);
    }

    @GetMapping("/api/vinculos/solicitacoes")
    List<SolicitacaoResponse> meusPedidos(@AuthenticationPrincipal Jwt jwt) {
        return solicitacoes.meusPedidosDeVinculo(UsuarioAutenticado.id(jwt));
    }

    @DeleteMapping("/api/vinculos/solicitacoes/{solicitacaoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancelar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID solicitacaoId) {
        solicitacoes.cancelar(UsuarioAutenticado.id(jwt), solicitacaoId);
    }

    @GetMapping("/api/convites/{codigo}")
    ConvitePublicoResponse convite(@AuthenticationPrincipal Jwt jwt, @PathVariable String codigo) {
        return convites.consultar(codigo, UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/convites/{codigo}/aceitar")
    MinhaClinicaResponse aceitar(@AuthenticationPrincipal Jwt jwt, @PathVariable String codigo) {
        return convites.aceitar(codigo, UsuarioAutenticado.id(jwt));
    }

}
