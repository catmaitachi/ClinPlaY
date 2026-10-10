package com.clinplay.api.modules.admin.controllers;

import java.time.LocalDate;
import org.springframework.web.bind.annotation.*;
import com.clinplay.api.modules.admin.services.EstatisticasAdminService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/estatisticas")
@RequiredArgsConstructor
public class EstatisticasAdminController {
    private final EstatisticasAdminService estatisticas;
    @GetMapping
    EstatisticasAdminService.Estatisticas consultar(@RequestParam(required = false) LocalDate inicio,
            @RequestParam(required = false) LocalDate fim) { return estatisticas.consultar(inicio, fim); }
}
