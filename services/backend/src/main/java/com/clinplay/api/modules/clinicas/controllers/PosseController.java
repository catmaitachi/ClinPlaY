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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PossePendente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PosseRecebida;
import com.clinplay.api.modules.clinicas.services.PosseService;
import com.clinplay.api.modules.clinicas.services.PosseService.PedidoDePosse;

import lombok.RequiredArgsConstructor;

/**
 * A passagem de posse (RF35; CLI-Q2, CLI-A12), as rotas do plano de clínicas (tarefa 7): o
 * responsável propõe e cancela pela clínica; quem recebe lê e responde pelas suas.
 */
@RestController
@RequiredArgsConstructor
public class PosseController {

    private final PosseService posse;

    @PostMapping("/api/clinicas/{clinicaId}/posse")
    @ResponseStatus(HttpStatus.CREATED)
    PossePendente propor(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) PedidoDePosse pedido) {
        return posse.propor(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @DeleteMapping("/api/clinicas/{clinicaId}/posse")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancelar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        posse.cancelar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/me/posses")
    List<PosseRecebida> recebidas(@AuthenticationPrincipal Jwt jwt) {
        return posse.recebidas(UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/me/posses/{posseId}/aceitar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void aceitar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID posseId) {
        posse.aceitar(UsuarioAutenticado.id(jwt), posseId);
    }

    @PostMapping("/api/me/posses/{posseId}/recusar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void recusar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID posseId) {
        posse.recusar(UsuarioAutenticado.id(jwt), posseId);
    }

}
