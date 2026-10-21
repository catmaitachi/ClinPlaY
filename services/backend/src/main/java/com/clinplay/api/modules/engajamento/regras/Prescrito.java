package com.clinplay.api.modules.engajamento.regras;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.TreeSet;

/**
 * O que as regras de engajamento precisam saber de uma prescrição: desde quando ela vale,
 * de quantos em quantos dias, e em que dias houve execução concluída.
 *
 * <p>Os dias chegam já no fuso da clínica (a meia-noite que conta é a dela). Repetir um
 * dia não muda nada: duas execuções no mesmo dia valem uma, como na demo.
 *
 * @param inicio    o dia em que a prescrição passou a valer
 * @param intervalo de 1 a 30 dias
 * @param execucoes os dias com execução, em qualquer ordem
 */
public record Prescrito(LocalDate inicio, int intervalo, List<LocalDate> execucoes) {

    public Prescrito {
        if (intervalo < 1) {
            throw new IllegalArgumentException("O intervalo é de pelo menos 1 dia.");
        }
        execucoes = List.copyOf(new TreeSet<>(execucoes));
    }

    public static Prescrito de(LocalDate inicio, int intervalo, Collection<LocalDate> execucoes) {
        return new Prescrito(inicio, intervalo, List.copyOf(execucoes));
    }
}
