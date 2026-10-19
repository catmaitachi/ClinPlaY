package com.clinplay.api.modules.payroll.errors;

import org.springframework.http.HttpStatus;

import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Erros da folha de pagamento (contratos, folhas, contracheques e lançamentos).
 *
 * <p>Fora de {@link ApiException} pela mesma razão de {@code ClinicaErros}: aquele arquivo
 * não deve virar o catálogo do sistema inteiro. O formato da resposta é o mesmo, porque é a
 * mesma exceção.
 *
 * <p>Quem não é da clínica, ou não tem a permissão de folha, recebe os erros do
 * {@code AcessoClinica} ({@code CLINICA_NAO_ENCONTRADA} e {@code SEM_PERMISSAO}) ANTES de
 * qualquer um destes: "folha fechada" dito a um estranho confirmaria que a folha existe.
 */
public final class FolhaErros {

    private FolhaErros() {
    }

    public static ApiException folhaNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "FOLHA_NAO_ENCONTRADA",
                "Folha de pagamento não encontrada.");
    }

    public static ApiException contrachequeNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "CONTRACHEQUE_NAO_ENCONTRADO",
                "Contracheque não encontrado.");
    }

    public static ApiException lancamentoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "LANCAMENTO_NAO_ENCONTRADO",
                "Este lançamento não está mais no contracheque.");
    }

    public static ApiException contratoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "CONTRATO_NAO_ENCONTRADO",
                "Esta pessoa não tem contrato de trabalho na clínica.");
    }

    /** Folha fechada é o registro do que foi pago: nem o dono a altera. */
    public static ApiException folhaFechada() {
        return new ApiException(HttpStatus.CONFLICT, "FOLHA_FECHADA",
                "Esta folha já foi fechada e não aceita mais alterações.");
    }

    /**
     * Folha sem contracheque não fecha (RF28): não há o que registrar, e fechada ela impediria
     * completar o mês com quem for contratado depois.
     */
    public static ApiException folhaVazia() {
        return new ApiException(HttpStatus.CONFLICT, "FOLHA_VAZIA",
                "Esta folha não tem contracheque nenhum. Abra a folha do mês de novo para incluir quem tem contrato.");
    }

    /**
     * O desligamento cai num mês cuja folha já fechou com o salário desta pessoa: a rescisão
     * pagaria de novo, como saldo de salário, dias que o contracheque fechado já pagou. A
     * competência vai na mensagem, como em {@code LIQUIDO_NEGATIVO}.
     */
    public static ApiException desligamentoEmFolhaFechada(String competencia) {
        return new ApiException(HttpStatus.CONFLICT, "DESLIGAMENTO_EM_FOLHA_FECHADA",
                "A folha de " + competencia + " já foi fechada com o salário desta pessoa. "
                        + "O desligamento precisa ser num mês depois do último fechado.");
    }

    public static ApiException competenciaInvalida() {
        return new ApiException(HttpStatus.BAD_REQUEST, "COMPETENCIA_INVALIDA",
                "Escolha uma competência entre janeiro de 2000 e o mês que vem.");
    }

    public static ApiException semContratos() {
        return new ApiException(HttpStatus.CONFLICT, "SEM_CONTRATOS",
                "Nenhum contrato de trabalho vigora nesta competência. Cadastre os contratos antes de abrir a folha.");
    }

    /** A categoria escolhida é da outra natureza (um provento mandado pelo endpoint de descontos). */
    public static ApiException categoriaInvalida() {
        return new ApiException(HttpStatus.BAD_REQUEST, "CATEGORIA_INVALIDA",
                "Esta categoria não pertence a este tipo de lançamento.");
    }

    public static ApiException descricaoObrigatoria() {
        return new ApiException(HttpStatus.BAD_REQUEST, "DESCRICAO_OBRIGATORIA",
                "Descreva o lançamento: a categoria \"outro\" sozinha não diz o que ele é.");
    }

    public static ApiException percentualInvalido(int maximo) {
        return new ApiException(HttpStatus.BAD_REQUEST, "PERCENTUAL_INVALIDO",
                "O percentual deste lançamento vai até " + maximo + "%.");
    }

    /**
     * A mensagem carrega o TETO, e é a exceção declarada à regra de traduzir pelo código,
     * como a contagem de {@code CONSELHO_EM_USO}: "não cabe" sem dizer quanto cabe obriga a
     * pessoa a fazer a conta de cabeça.
     */
    public static ApiException descontoExcedeProventos(String disponivel) {
        return new ApiException(HttpStatus.CONFLICT, "DESCONTO_EXCEDE_PROVENTOS",
                "Este desconto deixaria o líquido negativo. Cabem no máximo R$ " + disponivel + ".");
    }

    /** Uma mudança que não é um desconto novo (salário menor, provento a menos) deixaria o líquido negativo. */
    public static ApiException liquidoNegativo(String competencia) {
        return new ApiException(HttpStatus.CONFLICT, "LIQUIDO_NEGATIVO",
                "A mudança deixaria o contracheque de " + competencia
                        + " com líquido negativo. Ajuste os descontos dele antes.");
    }

    public static ApiException contratoEmUso() {
        return new ApiException(HttpStatus.CONFLICT, "CONTRATO_EM_USO",
                "Este contrato já tem contracheques e não pode ser excluído.");
    }

    public static ApiException admissaoInvalida() {
        return new ApiException(HttpStatus.BAD_REQUEST, "ADMISSAO_INVALIDA",
                "A admissão precisa ser uma data entre 1950 e o ano que vem.");
    }

    /** O contrato foi encerrado por rescisão: mudar o salário dele mudaria a conta já feita. */
    public static ApiException contratoEncerrado() {
        return new ApiException(HttpStatus.CONFLICT, "CONTRATO_ENCERRADO",
                "Este contrato foi encerrado por rescisão. Para alterá-lo, desfaça a rescisão antes.");
    }

    public static ApiException rescisaoNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "RESCISAO_NAO_ENCONTRADA",
                "Este contrato não tem rescisão registrada.");
    }

    public static ApiException desligamentoInvalido() {
        return new ApiException(HttpStatus.BAD_REQUEST, "DESLIGAMENTO_INVALIDO",
                "O desligamento precisa ser entre a admissão e daqui a 90 dias.");
    }

    /** A multa é sobre o saldo do FGTS, que mora na Caixa: sem ele não há conta. */
    public static ApiException fgtsObrigatorio() {
        return new ApiException(HttpStatus.BAD_REQUEST, "FGTS_OBRIGATORIO",
                "Informe o saldo do FGTS: a multa deste desligamento é calculada sobre ele.");
    }

    /**
     * A rescisão substitui o contracheque do mês do desligamento (o saldo de salário é pago
     * nela). O contracheque vazio sai sozinho; o que tem lançamento espera quem o lançou.
     */
    public static ApiException contrachequeComLancamentos(String competencia) {
        return new ApiException(HttpStatus.CONFLICT, "CONTRACHEQUE_COM_LANCAMENTOS",
                "O contracheque de " + competencia + " desta pessoa tem lançamentos, e a rescisão substitui esse "
                        + "contracheque. Remova os lançamentos dele antes.");
    }

}
