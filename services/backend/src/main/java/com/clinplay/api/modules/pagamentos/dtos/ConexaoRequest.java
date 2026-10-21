package com.clinplay.api.modules.pagamentos.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * O que o Mercado Pago devolveu à tela de retorno: o código de uso único e o estado que o
 * servidor emitiu. A clínica NÃO vem aqui; ela sai do estado assinado, e é o que impede
 * concluir a autorização de uma clínica em outra.
 */
public record ConexaoRequest(@NotBlank @Size(max = 512) String codigo, @NotBlank @Size(max = 1024) String estado) {
}
