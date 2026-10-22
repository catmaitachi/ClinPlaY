package com.clinplay.api.modules.mensagens.publico;

import java.util.List;

/** Os canais por onde a mensagem saiu e, por canal, o motivo de cada falha. */
public record ResultadoDoEnvio(List<Canal> enviados, List<String> falhas) {

    public boolean saiuPorAlgum() {
        return !enviados.isEmpty();
    }

    /** Para gravar junto do convite: "EMAIL, WHATSAPP" ou as falhas. */
    public String resumo() {
        if (saiuPorAlgum()) {
            return String.join(", ", enviados.stream().map(Enum::name).toList())
                    + (falhas.isEmpty() ? "" : "; falhou: " + String.join("; ", falhas));
        }
        return falhas.isEmpty() ? "nenhum contato" : "falhou: " + String.join("; ", falhas);
    }
}
