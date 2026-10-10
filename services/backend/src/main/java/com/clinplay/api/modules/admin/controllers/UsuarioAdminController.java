package com.clinplay.api.modules.admin.controllers;

import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.clinplay.api.modules.admin.dtos.UsuarioAdminRequest;
import com.clinplay.api.modules.admin.services.UsuarioAdminService;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/usuarios")
@RequiredArgsConstructor
public class UsuarioAdminController {
    private final UsuarioAdminService usuarios;
    public record StatusRequest(@NotNull StatusConta status) {}

    @GetMapping
    UsuarioAdminService.Pagina listar(@RequestParam(defaultValue = "") String busca,
            @RequestParam(required = false) Role papel,
            @RequestParam(required = false) UsuarioAdminService.Situacao situacao,
            @RequestParam(defaultValue = "0") int pagina, @RequestParam(defaultValue = "20") int porPagina) {
        return usuarios.listar(busca, papel, situacao, pagina, porPagina);
    }
    @GetMapping("/{id}") PerfilResponse consultar(@PathVariable UUID id) { return usuarios.consultar(id); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    PerfilResponse criar(@Valid @RequestBody UsuarioAdminRequest p) { return usuarios.criar(p); }
    @PutMapping("/{id}") PerfilResponse atualizar(@PathVariable UUID id, @Valid @RequestBody CriarPerfilRequest p) {
        return usuarios.atualizar(id, p);
    }
    @PatchMapping("/{id}/status") PerfilResponse status(@PathVariable UUID id, @Valid @RequestBody StatusRequest p) {
        return usuarios.alterarStatus(id, p.status());
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void excluir(@PathVariable UUID id) { usuarios.excluir(id); }
    @PostMapping("/{id}/recuperacao-senha") @ResponseStatus(HttpStatus.NO_CONTENT)
    void recuperar(@PathVariable UUID id) { usuarios.recuperarSenha(id); }
}
