package com.clinplay.api.modules.acompanhamentos.controllers;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoRequest;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoResponse;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoResumo;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/clinicas/{clinicaId}/acompanhamentos")
@RequiredArgsConstructor
public class AcompanhamentoController {

    private final AcompanhamentoService acompanhamentos;

    @GetMapping
    Pagina<AcompanhamentoResumo> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "") String busca, @RequestParam(required = false) AcompanhamentoService.Situacao situacao,
            @RequestParam(defaultValue = "false") boolean todos, @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int porPagina) {
        return acompanhamentos.listar(clinicaId, UsuarioAutenticado.id(jwt), busca, situacao, todos, pagina, porPagina);
    }

    @GetMapping("/{id}")
    AcompanhamentoResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return acompanhamentos.detalhar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AcompanhamentoResponse criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody AcompanhamentoRequest requisicao) {
        return acompanhamentos.criar(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
    }

    @PutMapping("/{id}")
    AcompanhamentoResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id,
            @Valid @RequestBody AcompanhamentoRequest requisicao) {
        return acompanhamentos.atualizar(clinicaId, UsuarioAutenticado.id(jwt), id, requisicao);
    }

    /** Finalizar é levar a progressão a 100%; o acompanhamento continua guardado. */
    @PostMapping("/{id}/finalizar")
    AcompanhamentoResponse finalizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return acompanhamentos.finalizar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        acompanhamentos.excluir(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

}
