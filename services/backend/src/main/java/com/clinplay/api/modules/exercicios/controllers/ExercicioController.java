package com.clinplay.api.modules.exercicios.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
import com.clinplay.api.modules.clinicas.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.exercicios.dtos.EscritaExercicioResponse;
import com.clinplay.api.modules.exercicios.dtos.ExercicioRequest;
import com.clinplay.api.modules.exercicios.dtos.ExercicioResponse;
import com.clinplay.api.modules.exercicios.dtos.JogoResponse;
import com.clinplay.api.modules.exercicios.services.ExercicioService;
import com.clinplay.api.modules.shared.dtos.Pagina;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/clinicas/{clinicaId}")
@RequiredArgsConstructor
public class ExercicioController {

    private final ExercicioService exercicios;

    @GetMapping("/exercicios")
    Pagina<ExercicioResponse> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "false") boolean comJogo,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "12") int porPagina) {
        return exercicios.listar(clinicaId, UsuarioAutenticado.id(jwt), busca, comJogo, pagina, porPagina);
    }

    @GetMapping("/exercicios/propostas")
    List<SolicitacaoResponse> minhasPropostas(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return exercicios.minhasPropostas(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/exercicios/{id}")
    ExercicioResponse detalhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return exercicios.detalhar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    /** 201 quando entrou na biblioteca, 202 quando virou proposta: aceito, mas ainda não feito. */
    @PostMapping("/exercicios")
    ResponseEntity<EscritaExercicioResponse> criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody ExercicioRequest requisicao) {
        EscritaExercicioResponse escrita = exercicios.criar(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
        return ResponseEntity.status(escrita.proposta() ? HttpStatus.ACCEPTED : HttpStatus.CREATED).body(escrita);
    }

    @PutMapping("/exercicios/{id}")
    ResponseEntity<EscritaExercicioResponse> atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID id, @Valid @RequestBody ExercicioRequest requisicao) {
        EscritaExercicioResponse escrita = exercicios.atualizar(clinicaId, UsuarioAutenticado.id(jwt), id, requisicao);
        return ResponseEntity.status(escrita.proposta() ? HttpStatus.ACCEPTED : HttpStatus.OK).body(escrita);
    }

    /** O {@code reutilizar()} do diagrama: uma cópia publicada, para criar uma variação. */
    @PostMapping("/exercicios/{id}/reutilizar")
    @ResponseStatus(HttpStatus.CREATED)
    ExercicioResponse reutilizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        return exercicios.reutilizar(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @DeleteMapping("/exercicios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID id) {
        exercicios.excluir(clinicaId, UsuarioAutenticado.id(jwt), id);
    }

    @GetMapping("/jogos")
    List<JogoResponse> jogos(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return exercicios.jogos(clinicaId, UsuarioAutenticado.id(jwt));
    }

}
