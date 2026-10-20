package com.clinplay.api.modules.acompanhamentos.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDoPacienteResponse;
import com.clinplay.api.modules.acompanhamentos.services.MeusAcompanhamentosService;

import lombok.RequiredArgsConstructor;

/**
 * Os acompanhamentos do paciente numa clínica (RF07). "Meus" no caminho porque a pessoa vem do
 * token, e nunca de um id na URL: não há como pedir os acompanhamentos de outra pessoa por aqui.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/meus-acompanhamentos")
@RequiredArgsConstructor
public class MeusAcompanhamentosController {

    private final MeusAcompanhamentosService acompanhamentos;

    @GetMapping
    List<AcompanhamentoDoPacienteResponse.Resumo> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return acompanhamentos.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/{acompanhamentoId}")
    AcompanhamentoDoPacienteResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID acompanhamentoId) {
        return acompanhamentos.detalhar(clinicaId, UsuarioAutenticado.id(jwt), acompanhamentoId);
    }

}
