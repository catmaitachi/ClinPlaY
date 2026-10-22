package com.clinplay.api.modules.agenda.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ConsultaDto;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.HorariosDoProfissional;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.MinhaConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PacienteParaAgendar;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PedidoDeConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PedidoDeHorarios;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ProfissionalParaAgendar;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.Remarcacao;
import com.clinplay.api.modules.agenda.services.AgendaService;
import com.clinplay.api.modules.auth.UsuarioAutenticado;

import lombok.RequiredArgsConstructor;

/** As rotas de {@code features/agenda/api.ts}, as mesmas da demo. */
@RestController
@RequiredArgsConstructor
public class AgendaController {

    private final AgendaService agenda;

    /* ---- A clínica ---- */

    @GetMapping("/api/clinicas/{clinicaId}/agenda/consultas")
    List<ConsultaDto> listar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(required = false) String de, @RequestParam(required = false) String ate,
            @RequestParam(required = false) String escopo) {
        return agenda.listar(clinicaId, UsuarioAutenticado.id(jwt), de, ate, escopo);
    }

    @PostMapping("/api/clinicas/{clinicaId}/agenda/consultas")
    @ResponseStatus(HttpStatus.CREATED)
    ConsultaDto marcar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) PedidoDeConsulta pedido) {
        return agenda.marcar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @PutMapping("/api/consultas/{id}")
    ConsultaDto remarcar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestBody(required = false) Remarcacao pedido) {
        return agenda.remarcar(id, UsuarioAutenticado.id(jwt), pedido);
    }

    @PostMapping("/api/consultas/{id}/cancelar")
    ConsultaDto cancelar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return agenda.cancelar(id, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/clinicas/{clinicaId}/agenda/pacientes")
    List<PacienteParaAgendar> pacientes(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return agenda.pacientes(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/clinicas/{clinicaId}/agenda/profissionais")
    List<ProfissionalParaAgendar> profissionais(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return agenda.profissionais(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/clinicas/{clinicaId}/agenda/horarios")
    HorariosDoProfissional horarios(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestParam(required = false) String profissional) {
        return agenda.horarios(clinicaId, UsuarioAutenticado.id(jwt), profissional);
    }

    @PutMapping("/api/clinicas/{clinicaId}/agenda/horarios")
    HorariosDoProfissional salvarHorarios(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) PedidoDeHorarios pedido) {
        return agenda.salvarHorarios(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    /* ---- O paciente ---- */

    @GetMapping("/api/me/consultas")
    List<MinhaConsulta> minhas(@AuthenticationPrincipal Jwt jwt) {
        return agenda.minhas(UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/me/consultas/{id}/confirmar")
    MinhaConsulta confirmar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return agenda.confirmar(UsuarioAutenticado.id(jwt), id);
    }

    @PostMapping("/api/me/consultas/{id}/cancelar")
    MinhaConsulta cancelarMinha(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return agenda.cancelarMinha(UsuarioAutenticado.id(jwt), id);
    }
}
