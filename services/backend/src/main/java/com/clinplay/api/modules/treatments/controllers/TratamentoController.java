package com.clinplay.api.modules.treatments.controllers;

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
import com.clinplay.api.modules.treatments.dtos.TratamentoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoResponse;
import com.clinplay.api.modules.treatments.dtos.TratamentoResumo;
import com.clinplay.api.modules.treatments.services.TratamentoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/clinicas/{clinicaId}/tratamentos")
@RequiredArgsConstructor
public class TratamentoController {

    private final TratamentoService tratamentos;

    @GetMapping
    Pagina<TratamentoResumo> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "") String busca, @RequestParam(required = false) TratamentoService.Situacao situacao,
            @RequestParam(defaultValue = "false") boolean todos, @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int porPagina) {
        return tratamentos.listar(clinicaId, UsuarioAutenticado.id(jwt), busca, situacao, todos, pagina, porPagina);
    }

    @GetMapping("/{id}")
    TratamentoResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return tratamentos.detalhar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    TratamentoResponse criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody TratamentoRequest requisicao) {
        return tratamentos.criar(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
    }

    @PutMapping("/{id}")
    TratamentoResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id,
            @Valid @RequestBody TratamentoRequest requisicao) {
        return tratamentos.atualizar(clinicaId, UsuarioAutenticado.id(jwt), id, requisicao);
    }

    /** Finalizar é levar a progressão a 100%; o tratamento continua guardado. */
    @PostMapping("/{id}/finalizar")
    TratamentoResponse finalizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return tratamentos.finalizar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        tratamentos.excluir(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

}
