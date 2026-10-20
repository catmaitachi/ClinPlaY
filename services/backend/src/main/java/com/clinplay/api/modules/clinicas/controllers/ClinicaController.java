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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.ClinicaRequest;
import com.clinplay.api.modules.clinicas.dtos.ClinicaResponse;
import com.clinplay.api.modules.clinicas.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinicas.services.ClinicaService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * A clínica em si. Toda rota que recebe {@code {clinicaId}} confere, no serviço, o vínculo
 * de quem chama com ESSA clínica (ver {@code AcessoClinica}); o {@code SecurityConfig} só
 * garante que a conta está ativa.
 */
@RestController
@RequestMapping("/api/clinicas")
@RequiredArgsConstructor
public class ClinicaController {

    private final ClinicaService clinicas;

    @GetMapping
    List<MinhaClinicaResponse> minhas(@AuthenticationPrincipal Jwt jwt) {
        return clinicas.minhas(UsuarioAutenticado.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    MinhaClinicaResponse criar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ClinicaRequest requisicao) {
        return clinicas.criar(UsuarioAutenticado.id(jwt), requisicao);
    }

    @GetMapping("/{clinicaId}")
    ClinicaResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return clinicas.detalhar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PutMapping("/{clinicaId}")
    ClinicaResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody ClinicaRequest requisicao) {
        return clinicas.atualizar(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
    }

    @DeleteMapping("/{clinicaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        clinicas.excluir(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** {@code POST} e não {@code DELETE}: quem chama não apaga a clínica, sai dela. */
    @PostMapping("/{clinicaId}/sair")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sair(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        clinicas.sair(clinicaId, UsuarioAutenticado.id(jwt));
    }

}
