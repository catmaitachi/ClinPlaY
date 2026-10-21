package com.clinplay.api.modules.clinicas.controllers;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.clinicas.dtos.EstatisticasDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.AoVivoDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ClinicaPublica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DadosDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoPaciente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoProfissional;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MeuPedido;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MinhaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PainelDaClinica;
import com.clinplay.api.modules.clinicas.services.GestaoService;
import com.clinplay.api.modules.clinicas.services.GestaoService.DadosPedidos;
import com.clinplay.api.modules.clinicas.services.GestaoService.PedidoDeConvite;
import com.clinplay.api.modules.clinicas.services.GestaoService.PedidoDePermissoes;
import com.clinplay.api.modules.clinicas.services.GestaoService.PedidoDeVinculo;
import com.clinplay.api.modules.clinicas.services.EstatisticasService;
import com.clinplay.api.modules.clinicas.services.PainelService;

import lombok.RequiredArgsConstructor;

/**
 * As rotas da área clínica do profissional, as mesmas de {@code features/clinicas/api.ts} e
 * da demo ({@code lib/demo/servidor.ts}). A clínica vem sempre da URL e é conferida contra o
 * vínculo de quem chama; quem não é dela recebe 404.
 */
@RestController
@RequiredArgsConstructor
public class ClinicaController {

    private final PainelService painel;
    private final GestaoService gestao;
    private final EstatisticasService estatisticas;

    /* ---- Eu ---- */

    @GetMapping("/api/me/clinicas")
    List<MinhaClinica> minhas(@AuthenticationPrincipal Jwt jwt) {
        return painel.minhasClinicas(UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/me/solicitacoes")
    List<MeuPedido> meusPedidos(@AuthenticationPrincipal Jwt jwt) {
        return painel.meusPedidos(UsuarioAutenticado.id(jwt));
    }

    public record PedidoDeModoSeguro(Boolean ligado) {
    }

    @PutMapping("/api/me/modo-seguro")
    Map<String, Boolean> modoSeguro(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) PedidoDeModoSeguro pedido) {
        return gestao.modoSeguro(UsuarioAutenticado.id(jwt), pedido == null ? null : pedido.ligado());
    }

    /* ---- Clínicas ---- */

    @GetMapping("/api/clinicas/busca")
    List<ClinicaPublica> buscar(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "") String q) {
        return painel.buscar(UsuarioAutenticado.id(jwt), q);
    }

    @PostMapping("/api/clinicas")
    @ResponseStatus(HttpStatus.CREATED)
    MinhaClinica criar(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) DadosPedidos pedido) {
        return gestao.criar(UsuarioAutenticado.id(jwt), pedido);
    }

    @PutMapping("/api/clinicas/{clinicaId}")
    DadosDaClinica editar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) DadosPedidos pedido) {
        return gestao.editar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    @GetMapping("/api/clinicas/{clinicaId}/painel")
    PainelDaClinica painel(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return painel.painel(clinicaId, UsuarioAutenticado.id(jwt));
    }

    @GetMapping("/api/clinicas/{clinicaId}/ao-vivo")
    AoVivoDaClinica aoVivo(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return painel.aoVivo(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /** As estatísticas da clínica (RF22): da permissão de clínica, como a página de dados. */
    @GetMapping("/api/clinicas/{clinicaId}/estatisticas")
    EstatisticasDaClinica estatisticas(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId) {
        return estatisticas.daClinica(clinicaId, UsuarioAutenticado.id(jwt));
    }

    /* ---- Pedidos e convites ---- */

    @PostMapping("/api/vinculos/solicitacoes")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> pedirVinculo(@AuthenticationPrincipal Jwt jwt, @RequestBody(required = false) PedidoDeVinculo pedido) {
        return gestao.pedirVinculo(UsuarioAutenticado.id(jwt), pedido);
    }

    @PostMapping("/api/clinicas/{clinicaId}/solicitacoes/{solicitacaoId}/aprovar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void aprovar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID solicitacaoId) {
        gestao.responder(clinicaId, UsuarioAutenticado.id(jwt), solicitacaoId, true);
    }

    @PostMapping("/api/clinicas/{clinicaId}/solicitacoes/{solicitacaoId}/recusar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void recusar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID solicitacaoId) {
        gestao.responder(clinicaId, UsuarioAutenticado.id(jwt), solicitacaoId, false);
    }

    @PostMapping("/api/clinicas/{clinicaId}/convites")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> convidar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @RequestBody(required = false) PedidoDeConvite pedido) {
        return gestao.convidar(clinicaId, UsuarioAutenticado.id(jwt), pedido);
    }

    /* ---- Pacientes e profissionais ---- */

    @GetMapping("/api/clinicas/{clinicaId}/pacientes/{vinculoId}")
    DetalheDoPaciente paciente(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        return painel.detalheDoPaciente(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

    @PostMapping("/api/clinicas/{clinicaId}/pacientes/{vinculoId}/desativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void desativarPaciente(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        gestao.alterarPaciente(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, false);
    }

    @PostMapping("/api/clinicas/{clinicaId}/pacientes/{vinculoId}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reativarPaciente(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId, @PathVariable UUID vinculoId) {
        gestao.alterarPaciente(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, true);
    }

    @GetMapping("/api/clinicas/{clinicaId}/profissionais/{vinculoId}")
    DetalheDoProfissional profissional(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId) {
        return painel.detalheDoProfissional(clinicaId, UsuarioAutenticado.id(jwt), vinculoId);
    }

    @PutMapping("/api/clinicas/{clinicaId}/profissionais/{vinculoId}/permissoes")
    DetalheDoProfissional permissoes(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId, @RequestBody(required = false) PedidoDePermissoes pedido) {
        return gestao.alterarPermissoes(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, pedido);
    }

    @PostMapping("/api/clinicas/{clinicaId}/profissionais/{vinculoId}/desativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void desativarProfissional(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId) {
        gestao.alterarProfissional(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, false);
    }

    @PostMapping("/api/clinicas/{clinicaId}/profissionais/{vinculoId}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reativarProfissional(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID vinculoId) {
        gestao.alterarProfissional(clinicaId, UsuarioAutenticado.id(jwt), vinculoId, true);
    }
}
