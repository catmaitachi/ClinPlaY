package com.clinplay.api.modules.profiles.models;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O último código pedido para confirmar o telefone da conta (NOT-L1). Um por conta: pedir
 * outro substitui o anterior. Guarda o hash, nunca o código, e o telefone para o qual foi,
 * para um código não confirmar o número que entrou no lugar dele.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "codigos_de_telefone")
public class CodigoDeTelefone {

    @Id
    @Column(name = "usuario_id")
    private UUID usuarioId;

    @Column(nullable = false, length = 20)
    private String telefone;

    @Column(name = "codigo_hash", nullable = false, length = 64)
    private String codigoHash;

    @Column(name = "expira_em", nullable = false)
    private Instant expiraEm;

    @Column(nullable = false)
    private int tentativas;

    @Column(name = "ultimo_envio_em", nullable = false)
    private Instant ultimoEnvioEm;

    @Column(nullable = false)
    private int envios;

    @Column(name = "janela_desde", nullable = false)
    private Instant janelaDesde;
}
