package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

/** Campos que o próprio usuário pode alterar. Papel e status não estão aqui de propósito. */
public record AtualizarPerfilRequest(
        @NotBlank @Size(max = Usuario.NOME_TAMANHO_MAXIMO) String nome,
        @NotBlank @Size(max = 20) String telefone,
        @NotNull @Past LocalDate nascimento,
        String avatar,

        /**
         * Só faz sentido para fisioterapeuta, e é o ÚNICO campo opcional do corpo.
         *
         * <p>Os quatro de cima seguem a regra do endpoint, que substitui e não faz merge:
         * o cliente manda os quatro sempre. Este é bloco à parte porque a alternativa
         * seria pior. Registro, especialidade e conselho são {@code nullable = false} no
         * banco, então "ausente significa apagar" nem é possível; e exigi-los em todo PUT
         * obrigaria um paciente a mandar campos que ele não tem. Bloco presente substitui
         * os três de uma vez; bloco ausente não toca em nada.
         */
        @Valid DadosProfissionaisRequest dadosProfissionais) {

    /** Os três campos profissionais que o próprio profissional pode corrigir. */
    public record DadosProfissionaisRequest(
            @NotBlank @Size(max = 40) String registro,
            @NotBlank @Size(max = 120) String especialidade,
            @NotNull UUID conselhoId) {
    }

}
