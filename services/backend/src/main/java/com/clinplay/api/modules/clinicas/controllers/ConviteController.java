package com.clinplay.api.modules.clinicas.controllers;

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

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteAceitoDto;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.PaginaDoConvite;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.PedidoDeConvite;
import com.clinplay.api.modules.clinicas.services.ConviteService;
import com.clinplay.api.modules.clinicas.services.PacientesDaClinica;
import com.clinplay.api.modules.clinicas.services.PacientesDaClinica.NovoPaciente;

import lombok.RequiredArgsConstructor;

/** O convite (CLI-L1) e o contato do paciente sem conta. */
@RestController
@RequiredArgsConstructor
public class ConviteController {

    private final ConviteService convites;
    private final PacientesDaClinica pacientes;

    @PostMapping("/api/clinicas/{clinicaId}/convites")
    @ResponseStatus(HttpStatus.CREATED)
    ConviteDto convidar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) PedidoDeConvite pedido) {
        return convites.convidar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @PostMapping("/api/clinicas/{clinicaId}/convites/{conviteId}/reenviar")
    ConviteDto reenviar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID conviteId) {
        return convites.reenviar(clinicaId, UsuarioAutenticado.id(jwt), conviteId);
    }

    /** "Convidar" ou "Reenviar" no paciente sem conta: o mesmo link, para o contato de agora. */
    @PostMapping("/api/clinicas/{clinicaId}/pacientes/{vinculoId}/convite")
    ConviteDto convidarPaciente(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        return convites.convidarPacienteDaClinica(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

    @PutMapping("/api/clinicas/{clinicaId}/pacientes/{vinculoId}/contato")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void editarContato(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId,
            @RequestBody(required = false) NovoPaciente pedido) {
        pacientes.editarContato(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, pedido);
    }

    /** Pública: o link abre antes de a pessoa ter conta. Com sessão, mostra mais (ver o serviço). */
    @GetMapping("/api/convites/{codigo}")
    PaginaDoConvite pagina(@AuthenticationPrincipal Jwt jwt, @PathVariable String codigo) {
        return convites.pagina(codigo, jwt == null ? null : UsuarioAutenticado.id(jwt));
    }

    @PostMapping("/api/convites/{codigo}/aceitar")
    ConviteAceitoDto aceitar(@AuthenticationPrincipal Jwt jwt, @PathVariable String codigo) {
        return convites.aceitar(codigo, UsuarioAutenticado.id(jwt));
    }
}
