package com.clinplay.api.modules.coupons.controllers;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.clinplay.api.modules.coupons.dtos.*;
import com.clinplay.api.modules.coupons.services.CupomAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController @RequestMapping("/api/admin/cupons") @RequiredArgsConstructor
public class CupomAdminController {
    private final CupomAdminService cupons;
    public record Pagina(List<CupomResponse> itens, long total, int pagina, int porPagina) {}
    @GetMapping Pagina listar(@RequestParam(defaultValue = "") String busca,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "20") int porPagina) {
        var p = cupons.listar(busca, pagina, porPagina);
        return new Pagina(p.getContent(), p.getTotalElements(), pagina, porPagina);
    }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    CupomResponse criar(@Valid @RequestBody CupomRequest p) { return cupons.criar(p); }
    @PutMapping("/{id}") CupomResponse atualizar(@PathVariable UUID id, @Valid @RequestBody CupomRequest p) { return cupons.atualizar(id, p); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@PathVariable UUID id) { cupons.excluir(id); }
}
