package com.clinplay.api.modules.clinicas.dtos;

import java.util.List;

/** O contrato do convite (CLI-L1): o que quem convida vê, e a página que o convidado abre. */
public final class ConviteDtos {

    private ConviteDtos() {
    }

    /**
     * Convidar: o papel, como chamar a pessoa e pelo menos um contato. No de paciente, o nome
     * é obrigatório, porque a pessoa vira paciente da clínica sem conta na hora.
     */
    public record PedidoDeConvite(String papel, String nome, String email, String telefone) {
    }

    /**
     * O convite visto por quem convidou.
     *
     * @param situacao PENDENTE, ACEITO, EXPIRADO ou REVOGADO
     * @param envio    o resumo do último envio (canais que saíram, ou a falha); nulo antes do
     *                 primeiro
     */
    public record ConviteDto(String id, String codigo, String link, String papel, String nome, String email,
            String telefone, String situacao, String expiraEm, String enviadoEm, String envio) {
    }

    public record ClinicaDoConvite(String id, String nome, String cidade, String uf, String especialidade) {
    }

    /** O acompanhamento que espera o paciente: só para quem abriu a página com sessão. */
    public record AcompanhamentoQueEspera(String titulo, String profissional, boolean comPreco) {
    }

    /**
     * A página do convite, aberta pelo link.
     *
     * @param situacao        PENDENTE, ACEITO, EXPIRADO ou REVOGADO
     * @param esperando       quantos acompanhamentos esperam o paciente
     * @param acompanhamentos os títulos, só com sessão de paciente; sem sessão, vazio
     */
    public record PaginaDoConvite(String codigo, String papel, String situacao, ClinicaDoConvite clinica,
            String convidouPor, String nome, String expiraEm, int esperando,
            List<AcompanhamentoQueEspera> acompanhamentos) {
    }

    /** Aceito: para onde a tela leva a pessoa. */
    public record ConviteAceitoDto(String clinicaId, String papel) {
    }
}
