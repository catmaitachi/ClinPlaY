package com.clinplay.api.modules.shared.errors;

import java.util.HashMap;
import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ErroResponse> tratarApi(ApiException e) {
        return ResponseEntity.status(e.getStatus())
                .body(new ErroResponse(e.getCodigo(), e.getMessage(), e.getCampos()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErroResponse> tratarValidacao(MethodArgumentNotValidException e) {
        Map<String, String> campos = new HashMap<>();
        e.getBindingResult().getFieldErrors()
                .forEach(erro -> campos.putIfAbsent(erro.getField(), erro.getDefaultMessage()));

        return ResponseEntity.badRequest().body(new ErroResponse(
                "DADOS_INVALIDOS", "Confira os campos informados.", campos));
    }

    /**
     * Sem este handler, a negação vinda de dentro do controller viraria 500 — o handler
     * genérico abaixo a capturaria antes do Spring Security traduzi-la.
     */
    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErroResponse> tratarAcessoNegado(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErroResponse(
                "ACESSO_NEGADO", "Sua conta não tem acesso a este recurso."));
    }

    @ExceptionHandler({org.springframework.http.converter.HttpMessageNotReadableException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    ResponseEntity<ErroResponse> tratarFormatoInvalido(Exception e) {
        return ResponseEntity.badRequest().body(new ErroResponse(
                "DADOS_INVALIDOS", "Confira os campos e os filtros informados."));
    }

    /**
     * Violação de unicidade não é falha do servidor: devolver 500 aqui esconderia a causa
     * real (e-mail ou registro já usado) atrás de "erro interno".
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErroResponse> tratarConflito(DataIntegrityViolationException e) {
        log.warn("Conflito de integridade ao gravar perfil", e);
        String detalhe = String.valueOf(e.getMostSpecificCause().getMessage()).toLowerCase();

        ApiException traduzido = detalhe.contains("(email)")
                ? ApiException.emailEmUso()
                : detalhe.contains("(registro)")
                        ? ApiException.registroEmUso()
                        : new ApiException(HttpStatus.CONFLICT, "CONFLITO",
                                "Estes dados já estão em uso por outro cadastro.");

        return ResponseEntity.status(traduzido.getStatus())
                .body(new ErroResponse(traduzido.getCodigo(), traduzido.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErroResponse> tratarInesperado(Exception e) {
        log.error("Erro não tratado na API", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErroResponse(
                "ERRO_INTERNO", "Não foi possível concluir a operação."));
    }

}
