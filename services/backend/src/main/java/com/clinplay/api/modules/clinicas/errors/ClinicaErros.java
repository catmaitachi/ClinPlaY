package com.clinplay.api.modules.clinicas.errors;

import org.springframework.http.HttpStatus;

import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Erros da área clínica (clínicas, vínculos, convites, exercícios e acompanhamentos).
 *
 * <p>Ficam fora de {@link ApiException} para aquele arquivo não virar o catálogo de erros
 * do sistema inteiro; o formato da resposta é o mesmo, porque é a mesma exceção.
 */
public final class ClinicaErros {

    private ClinicaErros() {
    }

    /**
     * Também é a resposta para quem NÃO é da clínica, e de propósito: 403 diria a um
     * estranho que aquele id existe. Para quem não pertence, a clínica não existe.
     */
    public static ApiException clinicaNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "CLINICA_NAO_ENCONTRADA",
                "Clínica não encontrada.");
    }

    public static ApiException semPermissao() {
        return new ApiException(HttpStatus.FORBIDDEN, "SEM_PERMISSAO",
                "Você não tem permissão para esta ação nesta clínica.");
    }

    public static ApiException apenasProfissional() {
        return new ApiException(HttpStatus.FORBIDDEN, "APENAS_PROFISSIONAL",
                "Esta ação é exclusiva de fisioterapeutas.");
    }

    public static ApiException papelSemClinica() {
        return new ApiException(HttpStatus.FORBIDDEN, "PAPEL_SEM_CLINICA",
                "Contas de administrador não se vinculam a clínicas.");
    }

    public static ApiException tagEmUso() {
        return new ApiException(HttpStatus.CONFLICT, "TAG_EM_USO",
                "Esta tag já pertence a outra clínica. Escolha outra.");
    }

    public static ApiException cnpjEmUso() {
        return new ApiException(HttpStatus.CONFLICT, "CNPJ_EM_USO",
                "Já existe uma clínica com este CNPJ.");
    }

    public static ApiException jaVinculado() {
        return new ApiException(HttpStatus.CONFLICT, "JA_VINCULADO",
                "Você já faz parte desta clínica.");
    }

    public static ApiException solicitacaoPendente() {
        return new ApiException(HttpStatus.CONFLICT, "SOLICITACAO_PENDENTE",
                "Já existe um pedido seu aguardando resposta desta clínica.");
    }

    public static ApiException solicitacaoNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "SOLICITACAO_NAO_ENCONTRADA",
                "Solicitação não encontrada.");
    }

    public static ApiException solicitacaoJaRespondida() {
        return new ApiException(HttpStatus.CONFLICT, "SOLICITACAO_JA_RESPONDIDA",
                "Esta solicitação já foi respondida.");
    }

    public static ApiException conviteNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "CONVITE_NAO_ENCONTRADO",
                "Convite não encontrado.");
    }

    /** 410: o convite existiu e deixou de valer, que é diferente de nunca ter existido. */
    public static ApiException conviteIndisponivel() {
        return new ApiException(HttpStatus.GONE, "CONVITE_INDISPONIVEL",
                "Este convite expirou, atingiu o limite de usos ou foi revogado.");
    }

    public static ApiException conviteDeOutroTipo() {
        return new ApiException(HttpStatus.FORBIDDEN, "CONVITE_DE_OUTRO_TIPO",
                "Este convite é para outro tipo de conta.");
    }

    public static ApiException membroNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "MEMBRO_NAO_ENCONTRADO",
                "Esta pessoa não faz mais parte da clínica.");
    }

    /**
     * Uma clínica sem dono fica sem ninguém capaz de mudar permissões, aprovar equipe ou
     * excluí-la: ela vira um lugar de onde nada mais sai. Por isso o último dono não sai,
     * não é removido e não perde a permissão.
     */
    public static ApiException ultimoDono() {
        return new ApiException(HttpStatus.CONFLICT, "ULTIMO_DONO",
                "A clínica precisa de pelo menos um dono. Passe a posse a outra pessoa antes.");
    }

    public static ApiException apenasDonoAlteraDono() {
        return new ApiException(HttpStatus.FORBIDDEN, "APENAS_DONO",
                "Só um dono pode conceder, retirar ou remover a posse da clínica.");
    }

    public static ApiException exercicioNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "EXERCICIO_NAO_ENCONTRADO",
                "Exercício não encontrado.");
    }

    public static ApiException propostaPendente() {
        return new ApiException(HttpStatus.CONFLICT, "PROPOSTA_PENDENTE",
                "Você já tem uma proposta de edição deste exercício aguardando resposta.");
    }

    /** Exercício de outra clínica, ainda em proposta ou arquivado não entra em acompanhamento. */
    public static ApiException exercicioIndisponivel() {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "EXERCICIO_INDISPONIVEL",
                "Um dos exercícios escolhidos não está disponível na biblioteca desta clínica.");
    }

    public static ApiException acompanhamentoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "ACOMPANHAMENTO_NAO_ENCONTRADO",
                "Acompanhamento não encontrado.");
    }

    /** A regra de segurança central: só se atende paciente da mesma clínica. */
    public static ApiException pacienteForaDaClinica() {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "PACIENTE_FORA_DA_CLINICA",
                "Este paciente não está vinculado a esta clínica.");
    }

    public static ApiException profissionalForaDaClinica() {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "PROFISSIONAL_FORA_DA_CLINICA",
                "O profissional responsável precisa fazer parte da equipe desta clínica.");
    }

    /**
     * O acompanhamento aponta para o VÍNCULO (diagrama), então desfazer um vínculo com
     * acompanhamento apagaria o acompanhamento junto. A saída espera: o paciente só sai sem
     * acompanhamento nenhum na clínica, e o profissional passa os dele a outra pessoa antes.
     */
    public static ApiException pacienteComAcompanhamentos(long quantos) {
        return new ApiException(HttpStatus.CONFLICT, "PACIENTE_COM_ACOMPANHAMENTOS",
                (quantos == 1 ? "Há 1 acompanhamento" : "Há " + quantos + " acompanhamentos")
                        + " deste paciente na clínica. Eles precisam ser excluídos antes de o vínculo terminar.");
    }

    public static ApiException profissionalComAcompanhamentos(long quantos) {
        return new ApiException(HttpStatus.CONFLICT, "PROFISSIONAL_COM_ACOMPANHAMENTOS",
                (quantos == 1 ? "Há 1 acompanhamento conduzido" : "Há " + quantos + " acompanhamentos conduzidos")
                        + " por este profissional. Passe-os a outra pessoa da equipe antes de o vínculo terminar.");
    }

    /* ---- Os do contrato do painel, com os códigos da demo (lib/demo/servidor.ts) ---- */

    public static ApiException semPermissao(String mensagem) {
        return new ApiException(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", mensagem);
    }

    public static ApiException vinculoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Não encontramos o que você procurou.");
    }

    public static ApiException pedidoDuplicado() {
        return new ApiException(HttpStatus.CONFLICT, "PEDIDO_DUPLICADO", "Você já pediu para entrar nesta clínica.");
    }

    public static ApiException prescricaoDuplicada() {
        String frase = "Este exercício já está no acompanhamento.";
        return new ApiException(HttpStatus.CONFLICT, "PRESCRICAO_DUPLICADA", frase, java.util.Map.of("exercicioId", frase));
    }

    public static ApiException situacaoInvalida(String mensagem) {
        return new ApiException(HttpStatus.CONFLICT, "SITUACAO_INVALIDA", mensagem);
    }

    public static ApiException consultaSobreposta() {
        return new ApiException(HttpStatus.CONFLICT, "CONSULTA_SOBREPOSTA", "Você já tem consulta nesse horário.",
                java.util.Map.of("hora", "Já há consulta sua nesse horário."));
    }

    public static ApiException feedbackPendente() {
        return new ApiException(HttpStatus.CONFLICT, "FEEDBACK_PENDENTE",
                "Conte como foi a última vez antes de começar de novo.");
    }

    public static ApiException exercicioBloqueado() {
        return new ApiException(HttpStatus.CONFLICT, "EXERCICIO_BLOQUEADO", "Este exercício ainda não liberou.");
    }

    public static ApiException execucaoNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "EXECUCAO_NAO_ENCONTRADA", "Não encontramos esta execução.");
    }

    /** Uma passagem de posse por vez em cada clínica (CLI-Q2). */
    public static ApiException possePendente() {
        return new ApiException(HttpStatus.CONFLICT, "POSSE_PENDENTE",
                "Já há uma passagem de posse esperando resposta. Cancele-a antes de propor outra.");
    }

    /** A passagem não existe, já foi respondida, ou não é de quem chama: para ele, tanto faz. */
    public static ApiException posseNaoEncontrada() {
        return new ApiException(HttpStatus.NOT_FOUND, "POSSE_NAO_ENCONTRADA", "Não encontramos esta passagem de posse.");
    }

    /** CLI-A11: o responsável não sai sem antes passar a posse. */
    public static ApiException responsavelPorClinica(String clinica) {
        return new ApiException(HttpStatus.CONFLICT, "RESPONSAVEL_POR_CLINICA",
                "Você é o responsável pela clínica " + clinica + ". Passe a posse a outro profissional antes de desabilitar a conta.");
    }

}
