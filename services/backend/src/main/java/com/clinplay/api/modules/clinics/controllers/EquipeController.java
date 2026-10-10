package com.clinplay.api.modules.clinics.controllers;

import java.util.List;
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
import com.clinplay.api.modules.clinics.dtos.ConviteRequest;
import com.clinplay.api.modules.clinics.dtos.ConviteResponse;
import com.clinplay.api.modules.clinics.dtos.EventoResponse;
import com.clinplay.api.modules.clinics.dtos.PacienteMembroResponse;
import com.clinplay.api.modules.clinics.dtos.PermissoesDto;
import com.clinplay.api.modules.clinics.dtos.ProfissionalMembroResponse;
import com.clinplay.api.modules.clinics.dtos.RespostaRequest;
import com.clinplay.api.modules.clinics.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinics.services.ConviteService;
import com.clinplay.api.modules.clinics.services.HistoricoService;
import com.clinplay.api.modules.clinics.services.MembrosService;
import com.clinplay.api.modules.clinics.services.SolicitacaoService;
import com.clinplay.api.modules.shared.dtos.Pagina;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** O que a EQUIPE gerencia dentro da clínica: pacientes, profissionais, pedidos, convites e histórico. */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}")
@RequiredArgsConstructor
public class EquipeController {

    private final MembrosService membros;
    private final SolicitacaoService solicitacoes;
    private final ConviteService convites;
    private final HistoricoService historico;

    @GetMapping("/pacientes")
    Pagina<PacienteMembroResponse> pacientes(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "") String busca, @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int porPagina) {
        return membros.pacientes(clinicaId, UsuarioAutenticado.id(jwt), busca, pagina, porPagina);
    }

    @DeleteMapping("/pacientes/{vinculoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removerPaciente(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        membros.removerPaciente(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

    @GetMapping("/profissionais")
    List<ProfissionalMembroResponse> profissionais(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return membros.profissionais(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PutMapping("/profissionais/{vinculoId}/permissoes")
    ProfissionalMembroResponse permissoes(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId, @Valid @RequestBody PermissoesDto permissoes) {
        return membros.atualizarPermissoes(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, permissoes);
    }

    @DeleteMapping("/profissionais/{vinculoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removerProfissional(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        membros.removerProfissional(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

    @GetMapping("/solicitacoes")
    List<SolicitacaoResponse> pendentes(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return solicitacoes.pendentes(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/solicitacoes/{solicitacaoId}/aprovar")
    SolicitacaoResponse aprovar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID solicitacaoId, @Valid @RequestBody(required = false) RespostaRequest corpo) {
        return solicitacoes.responder(clinicaId, UsuarioAutenticado.id(jwt), solicitacaoId, true,
                corpo == null ? null : corpo.resposta());
    }

    @PostMapping("/solicitacoes/{solicitacaoId}/recusar")
    SolicitacaoResponse recusar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID solicitacaoId, @Valid @RequestBody(required = false) RespostaRequest corpo) {
        return solicitacoes.responder(clinicaId, UsuarioAutenticado.id(jwt), solicitacaoId, false,
                corpo == null ? null : corpo.resposta());
    }

    @GetMapping("/convites")
    List<ConviteResponse> convites(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return convites.listar(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/convites")
    @ResponseStatus(HttpStatus.CREATED)
    ConviteResponse criarConvite(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @Valid @RequestBody ConviteRequest requisicao) {
        return convites.criar(clinicaId, UsuarioAutenticado.id(jwt), requisicao);
    }

    @PostMapping("/convites/{conviteId}/revogar")
    ConviteResponse revogar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID conviteId) {
        return convites.revogar(clinicaId, UsuarioAutenticado.id(jwt), conviteId);
    }

    @GetMapping("/historico")
    Pagina<EventoResponse> historico(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "20") int porPagina) {
        return historico.daClinica(clinicaId, UsuarioAutenticado.id(jwt), pagina, porPagina);
    }

    @GetMapping("/historico/{entidadeId}")
    List<EventoResponse> historicoDe(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID entidadeId) {
        return historico.daEntidade(clinicaId, entidadeId, UsuarioAutenticado.id(jwt));
    }

}
