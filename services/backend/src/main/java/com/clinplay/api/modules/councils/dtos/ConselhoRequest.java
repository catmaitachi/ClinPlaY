package com.clinplay.api.modules.councils.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Corpo de criação e de edição de conselho. Os dois usam o mesmo record porque o PUT
 * substitui: não existe edição parcial aqui, e um DTO com todos os campos opcionais
 * deixaria "não mandei" e "quero apagar" indistinguíveis.
 *
 * @param nome sigla do conselho, como aparece na credencial ("CREFITO")
 * @param numero a região, sem a sigla ("3"); a tela junta os dois na exibição
 * @param uf duas letras maiúsculas, validadas por formato e não por lista fechada — a
 *     lista das 27 unidades federativas não muda, mas duplicá-la no backend só para
 *     recusar "XX" acrescenta um lugar para errar sem impedir nenhum dado ruim de
 *     verdade, que seria trocar SP por RJ
 */
public record ConselhoRequest(
        @NotBlank @Size(max = 40) String nome,
        @NotBlank @Size(max = 10) String numero,
        @NotBlank @Pattern(regexp = "^[A-Z]{2}$", message = "UF deve ter duas letras maiúsculas") String uf) {
}
