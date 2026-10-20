package com.clinplay.api.modules.shared;

import java.util.Locale;

/** Termo de busca para {@code like ... escape '\'}. */
public final class Busca {

    private Busca() {
    }

    /**
     * {@code %} e {@code _} digitados são texto, não curinga: sem o escape, buscar "100%"
     * casaria com tudo que começa com "100". É o mesmo acompanhamento da busca de cupons.
     */
    public static String termoLike(String busca) {
        return "%" + busca.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

}
