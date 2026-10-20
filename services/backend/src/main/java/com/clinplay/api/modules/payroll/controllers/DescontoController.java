package com.clinplay.api.modules.payroll.controllers;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.payroll.dtos.ContrachequeResponse;
import com.clinplay.api.modules.payroll.dtos.LancamentoRequest;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.services.LancamentoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Descontos de pagamento (RF25): faltas injustificadas, atrasos, adiantamentos salariais e
 * pensão alimentícia.
 *
 * <p>As três escritas devolvem o CONTRACHEQUE inteiro, já somado: a exclusão também,
 * porque tirar um desconto muda o líquido que está na tela.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/contracheques/{contrachequeId}/descontos")
@RequiredArgsConstructor
public class DescontoController {

    private static final NaturezaLancamento NATUREZA = NaturezaLancamento.DESCONTO;

    private final LancamentoService lancamentos;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ContrachequeResponse criar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID contrachequeId, @Valid @RequestBody LancamentoRequest requisicao) {
        return lancamentos.criar(clinicaId, UsuarioAutenticado.id(jwt), contrachequeId, NATUREZA, requisicao);
    }

    @PutMapping("/{lancamentoId}")
    ContrachequeResponse atualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID contrachequeId, @PathVariable UUID lancamentoId,
            @Valid @RequestBody LancamentoRequest requisicao) {
        return lancamentos.atualizar(clinicaId, UsuarioAutenticado.id(jwt), contrachequeId, lancamentoId, NATUREZA,
                requisicao);
    }

    @DeleteMapping("/{lancamentoId}")
    ContrachequeResponse excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID contrachequeId, @PathVariable UUID lancamentoId) {
        return lancamentos.excluir(clinicaId, UsuarioAutenticado.id(jwt), contrachequeId, lancamentoId, NATUREZA);
    }

}
