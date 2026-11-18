package com.clinplay.api.modules.notificacoes.controllers;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.Lembretes;
import com.clinplay.api.modules.notificacoes.dtos.LembretesDtos.PedidoDeLembretes;
import com.clinplay.api.modules.notificacoes.services.PreferenciasDeLembreteService;

import lombok.RequiredArgsConstructor;

/** As preferências de lembrete do paciente (RF06; NOT-03), as rotas do plano de notificações. */
@RestController
@RequiredArgsConstructor
public class LembretesController {

    private final PreferenciasDeLembreteService lembretes;

    @GetMapping("/api/me/notificacoes")
    Lembretes ler(@AuthenticationPrincipal Jwt jwt) {
        return lembretes.ler(UsuarioAutenticado.id(jwt));
    }

    @PutMapping("/api/me/notificacoes")
    Lembretes salvar(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) PedidoDeLembretes pedido) {
        return lembretes.salvar(UsuarioAutenticado.id(jwt), pedido);
    }

}
