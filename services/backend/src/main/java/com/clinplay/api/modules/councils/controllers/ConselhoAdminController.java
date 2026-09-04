package com.clinplay.api.modules.councils.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.councils.dtos.ConselhoAdminResponse;
import com.clinplay.api.modules.councils.dtos.ConselhoRequest;
import com.clinplay.api.modules.councils.services.ConselhoAdminService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Manutenção dos conselhos pelo administrador.
 *
 * <p>Mora em {@code /api/admin/**} de propósito, e não em {@code /api/conselhos} com
 * métodos diferentes: o prefixo é o que o {@code SecurityConfig} usa para exigir
 * {@code ROLE_ADMINISTRADOR} num casador só. Espalhar a exigência por método deixaria a
 * regra de acesso escrita em dois lugares, e o endpoint novo que alguém acrescentar sem
 * lembrar dela nasceria aberto para qualquer conta ativa.
 *
 * <p>A listagem pública continua onde estava, sem a contagem de fisioterapeutas: a tela de
 * cadastro precisa dos conselhos antes de existir sessão, e dado interno não vaza por ali.
 */
@RestController
@RequestMapping("/api/admin/conselhos")
@RequiredArgsConstructor
public class ConselhoAdminController {

    private final ConselhoAdminService conselhos;

    @GetMapping
    List<ConselhoAdminResponse> listar() {
        return conselhos.listar();
    }

    @PostMapping
    ResponseEntity<ConselhoAdminResponse> criar(@Valid @RequestBody ConselhoRequest requisicao) {
        return ResponseEntity.status(HttpStatus.CREATED).body(conselhos.criar(requisicao));
    }

    @PutMapping("/{id}")
    ConselhoAdminResponse atualizar(
            @PathVariable UUID id, @Valid @RequestBody ConselhoRequest requisicao) {

        return conselhos.atualizar(id, requisicao);
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> excluir(@PathVariable UUID id) {
        conselhos.excluir(id);
        return ResponseEntity.noContent().build();
    }

}
