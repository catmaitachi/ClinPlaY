package com.clinplay.api.modules.clinicas.publico;

import java.util.UUID;

/**
 * Quem aceitou o convite já era paciente da clínica com outra ficha (CLI-A17): tudo o que
 * apontava para {@code deId} passa a apontar para {@code paraId}, e {@code deId} é apagado em
 * seguida. Publicado dentro da transação, ANTES de apagar: cada módulo que guarda o paciente
 * da clínica (acompanhamentos, agenda) move o que é dele ao ouvir.
 */
public record PacientesFundidos(UUID deId, UUID paraId) {
}
