package com.clinplay.api.modules.payroll.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.payroll.dtos.AbrirFolhaRequest;
import com.clinplay.api.modules.payroll.dtos.FolhaResponse;
import com.clinplay.api.modules.payroll.services.FolhaService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/clinicas/{clinicaId}/folhas")
@RequiredArgsConstructor
public class FolhaController {

    private final FolhaService folhas;

    @GetMapping
    List<FolhaResponse> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return folhas.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** 201 quando a folha nasceu agora; 200 quando uma folha aberta foi completada. */
    @PostMapping
    ResponseEntity<FolhaResponse> abrir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody AbrirFolhaRequest requisicao) {
        FolhaService.Abertura abertura = folhas.abrir(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
        return ResponseEntity.status(abertura.criada() ? HttpStatus.CREATED : HttpStatus.OK).body(abertura.folha());
    }

    @GetMapping("/{folhaId}")
    FolhaResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID folhaId) {
        return folhas.detalhar(clinicaId, UsuarioAutenticado.id(jwt), folhaId);
    }

    /**
     * Fecha a folha (RF28). Um recurso "fechamento" e não um PATCH em {@code fechada}: não é
     * um campo que se edita, é um evento que grava o salário de cada um e não volta atrás.
     */
    @PostMapping("/{folhaId}/fechamento")
    FolhaResponse fechar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID folhaId) {
        return folhas.fechar(clinicaId, UsuarioAutenticado.id(jwt), folhaId);
    }

}
