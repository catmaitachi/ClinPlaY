package com.clinplay.api.modules.agenda.models;

/**
 * As situações da consulta ({@code spec/modulos/agenda.md}, AGE-L3): marcada ao criar ou
 * remarcar, confirmada pelo paciente nas 24 horas antes, cancelada por qualquer um dos dois.
 * Realizada e falta ficam para depois (AGE-L6); por isso o banco guarda texto, sem
 * {@code CHECK} (ver a migration V9).
 */
public enum SituacaoDaConsulta {

    MARCADA, CONFIRMADA, CANCELADA;

    /** Marcada e confirmada ocupam o horário; cancelada o libera (AGE-A01). */
    public boolean ocupa() {
        return this != CANCELADA;
    }
}
