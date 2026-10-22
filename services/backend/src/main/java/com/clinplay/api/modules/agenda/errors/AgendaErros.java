package com.clinplay.api.modules.agenda.errors;

import java.util.Map;

import org.springframework.http.HttpStatus;

import com.clinplay.api.modules.shared.errors.ApiException;

/** Os erros da agenda, com os códigos que a demo devolve ({@code lib/demo/servidor.ts}). */
public final class AgendaErros {

    private AgendaErros() {
    }

    public static ApiException consultaNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "CONSULTA_NAO_ENCONTRADA", "Não encontramos esta consulta.");
    }

    public static ApiException consultaSobreposta(boolean minha) {
        String frase = minha ? "Já há consulta sua nesse horário." : "O profissional já tem consulta nesse horário.";
        return new ApiException(HttpStatus.CONFLICT, "CONSULTA_SOBREPOSTA", frase, Map.of("hora", frase));
    }

    public static ApiException consultaPassada() {
        return new ApiException(HttpStatus.CONFLICT, "CONSULTA_PASSADA",
                "Esta consulta já começou. Ela fica na agenda como histórico.");
    }

    public static ApiException consultaCancelada() {
        return new ApiException(HttpStatus.CONFLICT, "CONSULTA_CANCELADA", "Esta consulta já foi cancelada.");
    }

    /** AGE-A09: só nas 24 horas antes, e só a marcada. */
    public static ApiException foraDaJanelaDeConfirmacao() {
        return new ApiException(HttpStatus.CONFLICT, "FORA_DA_JANELA",
                "A presença se confirma nas 24 horas antes da consulta.");
    }

    public static ApiException jaConfirmada() {
        return new ApiException(HttpStatus.CONFLICT, "JA_CONFIRMADA", "Você já confirmou esta consulta.");
    }
}
