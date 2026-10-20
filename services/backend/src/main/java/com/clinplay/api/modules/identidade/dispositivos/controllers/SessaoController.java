package com.clinplay.api.modules.identidade.dispositivos.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.clinplay.api.modules.auth.SessaoAutenticada;
import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.identidade.dispositivos.dtos.SessaoResponse;
import com.clinplay.api.modules.identidade.dispositivos.dtos.SessoesEncerradasResponse;
import com.clinplay.api.modules.identidade.dispositivos.errors.SessaoErros;
import com.clinplay.api.modules.identidade.dispositivos.services.SessaoService;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.shared.errors.ErroResponse;

import lombok.RequiredArgsConstructor;

/**
 * Dispositivos conectados (IDE-14, IDE-15): as sessões abertas da própria conta. Cada
 * sessão do GoTrue é um aparelho, e a rota fala a língua da tela.
 *
 * <p>Mora sob {@code /api/me} porque só existe o recurso do próprio usuário — não há, e
 * não deve haver sem regra própria no {@code SecurityConfig}, rota para ver ou derrubar a
 * sessão de outra pessoa. O acesso segue o {@code anyRequest} de lá: conta ativa.
 *
 * <p>Sair DESTE aparelho não é daqui: é o logout, feito pelo cliente direto no Supabase.
 */
@RestController
@RequestMapping("/api/me/dispositivos")
@RequiredArgsConstructor
public class SessaoController {

    private final SessaoService sessoes;

    @GetMapping
    List<SessaoResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return sessoes.listar(UsuarioAutenticado.id(jwt), SessaoAutenticada.id(jwt));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> encerrar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        sessoes.encerrar(UsuarioAutenticado.id(jwt), SessaoAutenticada.id(jwt), id);
        return ResponseEntity.noContent().build();
    }

    /**
     * "Sair de todos os outros aparelhos".
     *
     * <p>É {@code POST} numa ação nomeada, e não {@code DELETE /api/me/dispositivos} (como
     * o plano 02 sugeria), porque o verbo na coleção diria "apague todos", e o atual fica.
     * Mesmo raciocínio de {@code POST /api/me/desabilitar}.
     */
    @PostMapping("/encerrar-outros")
    SessoesEncerradasResponse encerrarOutras(@AuthenticationPrincipal Jwt jwt) {
        return sessoes.encerrarOutras(UsuarioAutenticado.id(jwt), SessaoAutenticada.id(jwt));
    }

    /**
     * Id que não é UUID é uma sessão que não existe, e responde como tal.
     *
     * <p>Sem este handler, a conversão falharia antes do método e cairia no tratador
     * genérico do {@code ApiExceptionHandler}: um 500 com "erro não tratado" no log a cada
     * id digitado errado. Fica aqui, no controller, porque handler local tem precedência
     * sobre o global sem precisar mexer nele.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ErroResponse> idInvalido() {
        ApiException erro = SessaoErros.dispositivoNaoEncontrado();
        return ResponseEntity.status(erro.getStatus())
                .body(new ErroResponse(erro.getCodigo(), erro.getMessage()));
    }

}
