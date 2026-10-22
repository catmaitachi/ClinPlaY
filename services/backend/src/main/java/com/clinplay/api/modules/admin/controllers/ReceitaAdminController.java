package com.clinplay.api.modules.admin.controllers;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * A receita das assinaturas das clínicas ({@code features/admin/types.ts}, {@code ReceitaAdmin}).
 *
 * <p>Ainda não há módulo de assinaturas no servidor (plano 04), então não há cobrança para
 * somar: a resposta é só {@code disponivel: false}, e a tela diz isso em vez de mostrar zero
 * (ADM-11). Quando as assinaturas existirem, esta rota passa a contar as cobranças pagas da
 * competência pedida, com o mesmo contrato que a demo já responde.
 */
@RestController
@RequestMapping("/api/admin/receita")
public class ReceitaAdminController {

    @GetMapping
    Map<String, Object> consultar(@RequestParam(required = false) String competencia) {
        return Map.of("disponivel", false);
    }
}
