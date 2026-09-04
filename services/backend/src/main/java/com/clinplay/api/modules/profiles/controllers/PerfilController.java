package com.clinplay.api.modules.profiles.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.services.PerfilService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PerfilController {

    private final PerfilService perfis;

    /** Provisionamento do perfil, logo após o signup no Supabase. */
    @PostMapping("/perfil")
    ResponseEntity<PerfilResponse> criar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CriarPerfilRequest requisicao) {

        PerfilResponse perfil = perfis.criar(
                UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt), requisicao);

        return ResponseEntity.status(HttpStatus.CREATED).body(perfil);
    }

    /**
     * O e-mail vai junto do id, e não é enfeite: quem manda nele é o GoTrue, e a coluna
     * de {@code clinplay.usuarios} é um espelho que precisa ser reconciliado a cada
     * leitura. Ver {@code PerfilService#sincronizarEmail}.
     */
    @GetMapping("/me")
    PerfilResponse eu(@AuthenticationPrincipal Jwt jwt) {
        return perfis.buscar(UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt));
    }

    @PutMapping("/me")
    PerfilResponse atualizar(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AtualizarPerfilRequest requisicao) {

        return perfis.atualizar(
                UsuarioAutenticado.id(jwt), UsuarioAutenticado.email(jwt), requisicao);
    }

}
