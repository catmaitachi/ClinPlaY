package com.clinplay.api.modules.payroll.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.payroll.dtos.ContratoRequest;
import com.clinplay.api.modules.payroll.dtos.FuncionarioResponse;
import com.clinplay.api.modules.payroll.services.ContratoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Contratos de trabalho da equipe. O contrato é endereçado pelo VÍNCULO, que é a chave
 * natural dele (um por vínculo): por isso o PUT cria ou substitui, sem POST.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/contratos")
@RequiredArgsConstructor
public class ContratoController {

    private final ContratoService contratos;

    @GetMapping
    List<FuncionarioResponse> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return contratos.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PutMapping("/{vinculoId}")
    FuncionarioResponse salvar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId, @Valid @RequestBody ContratoRequest requisicao) {
        return contratos.salvar(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, requisicao);
    }

    @DeleteMapping("/{vinculoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        contratos.excluir(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

}
