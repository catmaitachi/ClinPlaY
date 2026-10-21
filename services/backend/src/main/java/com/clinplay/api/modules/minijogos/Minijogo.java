package com.clinplay.api.modules.minijogos;

/**
 * O catálogo fechado de minijogos ({@code spec/modulos/minijogos.md}, MIN-05): Bolha e
 * Dash. A clínica escolhe entre eles; não cria os seus. É o mesmo catálogo de
 * {@code features/minijogo/catalogo.ts}.
 */
public enum Minijogo {

    BOLHA("Bolha", "A bolha cresce na ida e encolhe na volta."),
    DASH("Dash", "O play vai de um lado ao outro na ida e volta na volta.");

    private final String nome;
    private final String descricao;

    Minijogo(String nome, String descricao) {
        this.nome = nome;
        this.descricao = descricao;
    }

    public String getNome() {
        return nome;
    }

    public String getDescricao() {
        return descricao;
    }

    /** Nulo quando o texto não é um minijogo do catálogo. */
    public static Minijogo de(String id) {
        if (id == null) {
            return null;
        }
        for (Minijogo m : values()) {
            if (m.name().equals(id)) {
                return m;
            }
        }
        return null;
    }
}
