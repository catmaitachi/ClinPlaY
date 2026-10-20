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
 * Benefícios e adicionais (RF24): os proventos além do salário base. Benefícios são
 * vale-transporte, vale-refeição e plano de saúde; adicionais são noturno, periculosidade,
 * insalubridade, comissões, horas extras e décimo terceiro.
 *
 * <p>Gêmeo do {@link DescontoController}, com o mesmo serviço e as mesmas quatro portas. São
 * dois caminhos, e não um com a natureza no corpo, para a natureza nunca ser escolha do
 * cliente: a categoria de um lado é recusada pelo caminho do outro.
 */
@RestController
@RequestMapping("/api/clinicas/{clinicaId}/contracheques/{contrachequeId}/proventos")
@RequiredArgsConstructor
public class ProventoController {

    private static final NaturezaLancamento NATUREZA = NaturezaLancamento.PROVENTO;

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

    /** Tirar um provento pode deixar o líquido negativo, e nesse caso é recusado ({@code LIQUIDO_NEGATIVO}). */
    @DeleteMapping("/{lancamentoId}")
    ContrachequeResponse excluir(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID clinicaId,
            @PathVariable UUID contrachequeId, @PathVariable UUID lancamentoId) {
        return lancamentos.excluir(clinicaId, UsuarioAutenticado.id(jwt), contrachequeId, lancamentoId, NATUREZA);
    }

}
