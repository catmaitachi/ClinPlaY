package com.clinplay.api.modules.minijogos;

import java.util.Arrays;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** O catálogo fechado de minijogos, no formato de {@code features/minijogo/catalogo.ts}. */
@RestController
public class MinijogosController {

    public record MinijogoDto(String id, String nome, String descricao) {
    }

    @GetMapping("/api/minijogos")
    List<MinijogoDto> catalogo() {
        return Arrays.stream(Minijogo.values()).map(m -> new MinijogoDto(m.name(), m.getNome(), m.getDescricao())).toList();
    }
}
