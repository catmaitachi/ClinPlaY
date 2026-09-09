package com.clinplay.api.modules.shared.errors;

import org.springframework.http.HttpStatus;

import lombok.Getter;

/**
 * Erro de negócio com um código estável, legível por máquina.
 *
 * <p>O cliente trata pelo {@code codigo}, nunca pelo texto da mensagem — é o que permite
 * ao web e a um futuro app Flutter reagirem igual sem duplicar parsing.
 */
@Getter
public class ApiException extends RuntimeException {

    private final String codigo;
    private final HttpStatus status;

    public ApiException(HttpStatus status, String codigo, String mensagem) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
    }

    public static ApiException perfilNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "PERFIL_NAO_ENCONTRADO",
                "Este usuário ainda não tem perfil no ClinPlaY.");
    }

    public static ApiException conselhoNaoEncontrado() {
        return new ApiException(HttpStatus.NOT_FOUND, "CONSELHO_NAO_ENCONTRADO",
                "Conselho não encontrado.");
    }

    public static ApiException conselhoDuplicado() {
        return new ApiException(HttpStatus.CONFLICT, "CONSELHO_DUPLICADO",
                "Já existe um conselho com esse nome e número.");
    }

    /**
     * A mensagem carrega a CONTAGEM, e não só o fato.
     *
     * <p>"Não é possível excluir" deixa o administrador sem saber o tamanho do problema:
     * um vínculo ele resolve movendo o profissional, duzentos ele nem tenta. O número é a
     * diferença entre um aviso e uma instrução.
     */
    public static ApiException conselhoEmUso(long fisioterapeutas) {
        return new ApiException(HttpStatus.CONFLICT, "CONSELHO_EM_USO",
                fisioterapeutas == 1
                        ? "Há 1 fisioterapeuta vinculado a este conselho."
                        : "Há " + fisioterapeutas + " fisioterapeutas vinculados a este conselho.");
    }

    public static ApiException dadosInvalidos(String mensagem) {
        return new ApiException(HttpStatus.BAD_REQUEST, "DADOS_INVALIDOS", mensagem);
    }

    public static ApiException emailEmUso() {
        return new ApiException(HttpStatus.CONFLICT, "EMAIL_EM_USO",
                "Já existe um perfil com este e-mail.");
    }

    public static ApiException registroEmUso() {
        return new ApiException(HttpStatus.CONFLICT, "REGISTRO_EM_USO",
                "Este número de registro já está cadastrado.");
    }

    /**
     * Registro e conselho travam quando a verificação por CPF chega: eles passam a ser o
     * que o conselho confirmou, e não o que a pessoa digitou.
     *
     * <p>A tela nem oferece os campos nesse estado, então quem chega aqui veio por fora
     * dela — mesma família de {@code CONTA_JA_DESABILITADA}. Recusar em voz alta é melhor
     * que ignorar em silêncio: ignorado, o cliente acharia que gravou.
     */
    public static ApiException registroVerificado() {
        return new ApiException(HttpStatus.CONFLICT, "REGISTRO_VERIFICADO",
                "Registro e conselho já foram verificados e não podem mais ser alterados.");
    }

    public static ApiException contaJaDesabilitada() {
        return new ApiException(HttpStatus.CONFLICT, "CONTA_JA_DESABILITADA",
                "Esta conta já está desabilitada.");
    }

    public static ApiException contaNaoDesabilitada() {
        return new ApiException(HttpStatus.CONFLICT, "CONTA_NAO_DESABILITADA",
                "Esta conta está em uso e não precisa ser reativada.");
    }

    /**
     * Desabilitar exige conta em uso. Quem está bloqueado ou à espera de aprovação não
     * tem o que desativar, e deixar passar gravaria uma data de exclusão numa conta que
     * nunca chegou a existir para o usuário.
     */
    public static ApiException contaNaoEstaAtiva() {
        return new ApiException(HttpStatus.CONFLICT, "CONTA_NAO_ESTA_ATIVA",
                "Só uma conta ativa pode ser desabilitada.");
    }

}
