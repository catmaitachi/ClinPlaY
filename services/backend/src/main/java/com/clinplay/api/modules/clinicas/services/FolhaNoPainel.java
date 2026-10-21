package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

/**
 * O que o painel mostra da folha de pagamento: quantas pessoas ativas da equipe ainda não
 * têm contrato (o número que acende o item do menu). Mora aqui e é implementada no módulo
 * da folha, para a clínica não depender dela.
 */
public interface FolhaNoPainel {

    int pessoasSemContrato(UUID clinicaId);
}
