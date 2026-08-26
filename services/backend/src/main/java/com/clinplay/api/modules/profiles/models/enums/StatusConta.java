package com.clinplay.api.modules.profiles.models.enums;

/**
 * Estado da conta do usuário, persistido como {@code smallint} pelo
 * {@link com.clinplay.api.modules.profiles.models.converters.StatusContaConverter}.
 *
 * <p>É independente do soft delete ({@code deletadoEm}): uma conta pode estar ativa e
 * excluída, ou bloqueada e não excluída.
 */
public enum StatusConta {

    /** Conta criada mas sem acesso liberado. */
    INATIVO((byte) 0),

    /** Conta em uso normal. */
    ATIVO((byte) 1),

    /** Acesso suspenso por um administrador, ou à espera de aprovação manual. */
    BLOQUEADO((byte) 2);

    private final byte codigo;

    StatusConta(byte codigo) {
        this.codigo = codigo;
    }

    public byte getCodigo() {
        return codigo;
    }

    public static StatusConta porCodigo(byte codigo) {
        for (StatusConta status : values()) {
            if (status.codigo == codigo) {
                return status;
            }
        }
        throw new IllegalArgumentException("Status de conta desconhecido: " + codigo);
    }

}
