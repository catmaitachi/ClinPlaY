package com.clinplay.api.modules.payroll.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.payroll.dtos.RescisaoRequest;
import com.clinplay.api.modules.payroll.dtos.RescisaoResponse;
import com.clinplay.api.modules.payroll.services.RescisaoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Rescisões contratuais (RF27). Endereçadas pelo VÍNCULO, como o contrato: um vínculo tem no
 * máximo um contrato, e o contrato no máximo uma rescisão.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/rescisoes")
@RequiredArgsConstructor
public class RescisaoController {

    private final RescisaoService rescisoes;

    @GetMapping
    List<RescisaoResponse> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return rescisoes.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** Calcula sem gravar. É POST porque leva um corpo, e não muda nada. */
    @PostMapping("/{vinculoId}/simulacao")
    RescisaoResponse simular(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId, @Valid @RequestBody RescisaoRequest requisicao) {
        return rescisoes.simular(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, requisicao);
    }

    @PutMapping("/{vinculoId}")
    RescisaoResponse salvar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId, @Valid @RequestBody RescisaoRequest requisicao) {
        return rescisoes.salvar(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, requisicao);
    }

    @DeleteMapping("/{vinculoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        rescisoes.excluir(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

}
