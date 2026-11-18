package com.clinplay.api.modules.acompanhamentos.controllers;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AcompanhamentoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ExecucaoConcluida;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.GraficosDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.InicioDeExecucaoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ResumoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.StreakDto;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService.NovoTitulo;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService.PedidoDeTroca;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService.PedidoDePrescricao;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService.Criado;
import com.clinplay.api.modules.acompanhamentos.services.AcompanhamentoService.NovoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.services.ExecucaoService;
import com.clinplay.api.modules.acompanhamentos.services.ExecucaoService.Feedback;
import com.clinplay.api.modules.acompanhamentos.services.ExecucaoService.PedidoDeConclusao;
import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PacienteParaAcompanhar;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ProfissionalParaAcompanhar;
import com.clinplay.api.modules.engajamento.services.StreakService;

import lombok.RequiredArgsConstructor;

/**
 * As rotas de acompanhamento e execução de {@code features/acompanhamentos/api.ts} e
 * {@code features/clinicas/api.ts}. O acompanhamento tem um endereço só,
 * {@code /api/acompanhamentos/{id}}, para o profissional e para o paciente: quem pede decide
 * o que vem e o que pode.
 */
@RestController
@RequiredArgsConstructor
public class AcompanhamentoController {

    private final AcompanhamentoService acompanhamentos;
    private final ExecucaoService execucoes;
    private final StreakService streak;

    /* ---- O paciente ---- */

    @GetMapping("/api/me/acompanhamentos")
    List<ResumoDoAcompanhamento> meus(@AuthenticationPrincipal Jwt jwt) {
        return acompanhamentos.doPaciente(UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/me/streak")
    StreakDto minhaSequencia(@AuthenticationPrincipal Jwt jwt) {
        return streak.doPaciente(UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/prescricoes/{id}/execucoes/iniciar")
    InicioDeExecucaoDto iniciar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return execucoes.iniciar(UsuarioAutenticado.id(jwt), id);
    }

    @PostMapping("/api/execucoes/concluir")
    ExecucaoConcluida concluir(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) PedidoDeConclusao pedido) {
        return execucoes.concluir(UsuarioAutenticado.id(jwt), pedido);
    }

    @PostMapping("/api/execucoes/{id}/feedback")
    ExecucaoConcluida feedback(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) Feedback feedback) {
        return execucoes.feedback(UsuarioAutenticado.id(jwt), id, feedback);
    }

    /* ---- O acompanhamento, dos dois lados ---- */

    @GetMapping("/api/acompanhamentos/{id}")
    AcompanhamentoDto detalhe(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return acompanhamentos.detalhe(UsuarioAutenticado.id(jwt), id);
    }

    /* ---- O profissional ---- */

    @PostMapping("/api/clinicas/{clinicaId}/acompanhamentos")
    @ResponseStatus(HttpStatus.CREATED)
    Criado criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) NovoAcompanhamento pedido) {
        return acompanhamentos.criar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @GetMapping("/api/clinicas/{clinicaId}/pacientes-para-acompanhar")
    List<PacienteParaAcompanhar> pacientesParaAcompanhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return acompanhamentos.pacientesParaAcompanhar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** A equipe ativa, para criar em nome de outro ou passar o acompanhamento (ACO-Q5, ACO-Q10). */
    @GetMapping("/api/clinicas/{clinicaId}/profissionais-para-acompanhar")
    List<ProfissionalParaAcompanhar> profissionaisParaAcompanhar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return acompanhamentos.profissionaisParaAcompanhar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** Passar o acompanhamento a outro profissional da clínica (ACO-Q10); entra no histórico. */
    @PutMapping("/api/acompanhamentos/{id}/profissional")
    AcompanhamentoDto trocarProfissional(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) PedidoDeTroca pedido) {
        return acompanhamentos.trocarProfissional(UsuarioAutenticado.id(jwt), id, pedido);
    }

    @PutMapping("/api/acompanhamentos/{id}")
    AcompanhamentoDto renomear(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) NovoTitulo pedido) {
        return acompanhamentos.renomear(UsuarioAutenticado.id(jwt), id, pedido);
    }

    @PostMapping("/api/acompanhamentos/{id}/prescricoes")
    AcompanhamentoDto prescrever(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) PedidoDePrescricao pedido) {
        return acompanhamentos.prescrever(UsuarioAutenticado.id(jwt), id, pedido);
    }

    @PutMapping("/api/prescricoes/{id}")
    AcompanhamentoDto ajustar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) PedidoDePrescricao pedido) {
        return acompanhamentos.ajustar(UsuarioAutenticado.id(jwt), id, pedido);
    }

    @PostMapping("/api/acompanhamentos/{id}/finalizar")
    AcompanhamentoDto finalizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return acompanhamentos.finalizar(UsuarioAutenticado.id(jwt), id);
    }

    @GetMapping("/api/acompanhamentos/{id}/graficos")
    GraficosDto graficos(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return acompanhamentos.graficos(UsuarioAutenticado.id(jwt), id);
    }

    @PostMapping("/api/feedbacks/{id}/visto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void visto(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        execucoes.marcarVisto(UsuarioAutenticado.id(jwt), id);
    }
}
