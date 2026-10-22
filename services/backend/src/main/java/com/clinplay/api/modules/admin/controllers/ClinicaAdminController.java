package com.clinplay.api.modules.admin.controllers;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.admin.services.ClinicasAdminService;

import lombok.RequiredArgsConstructor;

/**
 * As clínicas do sistema na administração (ADM-08). Sob {@code /api/admin}, e é o prefixo que
 * exige {@code ROLE_ADMINISTRADOR} (ADM-10). Desativar e reativar (ADM-Q3) ainda não existem:
 * a página responde {@code gestaoDisponivel: false} e a tela não oferece os botões.
 */
@RestController
@RequestMapping("/api/admin/clinicas")
@RequiredArgsConstructor
public class ClinicaAdminController {

    private final ClinicasAdminService clinicas;

    @GetMapping
    ClinicasAdminService.Pagina listar(@RequestParam(defaultValue = "") String busca,
            @RequestParam(required = false) ClinicasAdminService.Situacao situacao,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "20") int porPagina) {
        return clinicas.listar(busca, situacao, pagina, porPagina);
    }
}
