package com.clinplay.api.modules.councils.controllers;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.councils.dtos.ConselhoResponse;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;

import lombok.RequiredArgsConstructor;

/**
 * Conselhos profissionais, mantidos pelo administrador. A listagem é pública porque a
 * tela de cadastro precisa dela antes de existir qualquer sessão.
 */
@RestController
@RequestMapping("/api/conselhos")
@RequiredArgsConstructor
public class ConselhoController {

    private final ConselhoRepository conselhos;

    @GetMapping
    List<ConselhoResponse> listar() {
        return conselhos.findAllByOrderByNomeAscUfAsc().stream()
                .map(ConselhoResponse::de)
                .toList();
    }

}
