package com.clinplay.api.modules.treatments.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.treatments.dtos.TratamentoDoPacienteResponse;
import com.clinplay.api.modules.treatments.services.MeusTratamentosService;

import lombok.RequiredArgsConstructor;

/**
 * Os tratamentos do paciente numa clínica (RF07). "Meus" no caminho porque a pessoa vem do
 * token, e nunca de um id na URL: não há como pedir os tratamentos de outra pessoa por aqui.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/meus-tratamentos")
@RequiredArgsConstructor
public class MeusTratamentosController {

    private final MeusTratamentosService tratamentos;

    @GetMapping
    List<TratamentoDoPacienteResponse.Resumo> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return tratamentos.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/{tratamentoId}")
    TratamentoDoPacienteResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID tratamentoId) {
        return tratamentos.detalhar(clinicaId, UsuarioAutenticado.id(jwt), tratamentoId);
    }

}
