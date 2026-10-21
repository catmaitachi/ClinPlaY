package com.clinplay.api.modules.exercicios.controllers;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoExercicio;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ExercicioDaBiblioteca;
import com.clinplay.api.modules.exercicios.services.BibliotecaService;
import com.clinplay.api.modules.exercicios.services.BibliotecaService.EdicaoDeExercicio;

import lombok.RequiredArgsConstructor;

/** A biblioteca de exercícios, nas rotas de {@code features/clinicas/api.ts}. */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/exercicios")
@RequiredArgsConstructor
public class BibliotecaController {

    private final BibliotecaService biblioteca;

    @GetMapping
    List<ExercicioDaBiblioteca> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return biblioteca.biblioteca(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PostMapping
    DetalheDoExercicio criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody EdicaoDeExercicio pedido) {
        return biblioteca.criar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @GetMapping("/{exercicioId}")
    DetalheDoExercicio detalhe(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID exercicioId) {
        return biblioteca.detalhe(clinicaId, UsuarioAutenticado.id(jwt), exercicioId);
    }

    @PutMapping("/{exercicioId}")
    DetalheDoExercicio editar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID exercicioId, @RequestBody EdicaoDeExercicio pedido) {
        return biblioteca.editar(clinicaId, UsuarioAutenticado.id(jwt), exercicioId, pedido);
    }

    @DeleteMapping("/{exercicioId}")
    Map<String, Boolean> excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID exercicioId) {
        return biblioteca.excluir(clinicaId, UsuarioAutenticado.id(jwt), exercicioId);
    }
}
