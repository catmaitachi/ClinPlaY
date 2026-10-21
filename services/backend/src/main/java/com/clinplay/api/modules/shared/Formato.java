package com.clinplay.api.modules.shared;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Datas e horas como o contrato do painel as lê: {@code AAAA-MM-DD} e
 * {@code AAAA-MM-DDTHH:MM:SS}, sem fuso, porque é a hora da clínica que a tela mostra.
 */
public final class Formato {

    private static final DateTimeFormatter DATA_HORA = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private Formato() {
    }

    public static String data(LocalDate dia) {
        return dia == null ? null : dia.toString();
    }

    /** Os segundos saem zerados: a agenda e o trilho trabalham em minutos. */
    public static String dataHora(LocalDate dia, LocalTime hora) {
        return dia == null || hora == null ? null
                : LocalDateTime.of(dia, hora.withSecond(0).withNano(0)).format(DATA_HORA);
    }

    public static String dataHora(LocalDateTime instante) {
        return instante == null ? null : instante.withSecond(0).withNano(0).format(DATA_HORA);
    }
}
