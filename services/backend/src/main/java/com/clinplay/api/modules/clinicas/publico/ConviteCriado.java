package com.clinplay.api.modules.clinicas.publico;

import java.util.UUID;

/**
 * Um convite foi criado ou reenviado. O envio pelo serviço de mensagens escuta este evento
 * depois do commit (CLI-L1): uma falha no envio nunca desfaz o convite.
 */
public record ConviteCriado(UUID conviteId) {
}
