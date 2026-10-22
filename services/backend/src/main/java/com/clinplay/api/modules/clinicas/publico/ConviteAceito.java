package com.clinplay.api.modules.clinicas.publico;

import java.util.UUID;

/**
 * Um convite foi aceito, na mesma transação do aceite. No convite de paciente,
 * {@code clinPacienteId} é o paciente da clínica que agora tem conta: o acompanhamento que
 * esperava por ele anda (ACO-L1). Nulo no convite de profissional.
 */
public record ConviteAceito(UUID clinicaId, UUID clinPacienteId) {
}
