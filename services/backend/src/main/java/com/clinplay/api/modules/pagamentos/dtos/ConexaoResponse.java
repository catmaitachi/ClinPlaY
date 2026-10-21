package com.clinplay.api.modules.pagamentos.dtos;

import java.util.UUID;

/** A conexão concluída, com a clínica: a tela de retorno é uma só e precisa saber para onde voltar. */
public record ConexaoResponse(UUID clinicaId, ContaResponse conta) {
}
