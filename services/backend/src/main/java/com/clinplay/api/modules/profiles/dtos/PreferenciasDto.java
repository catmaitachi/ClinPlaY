package com.clinplay.api.modules.profiles.dtos;

import com.clinplay.api.modules.profiles.models.Preferencias;
import com.clinplay.api.modules.profiles.models.enums.TamanhoFonte;
import com.clinplay.api.modules.profiles.models.enums.Tema;

import jakarta.validation.constraints.NotNull;

/**
 * Preferências de apresentação, no mesmo formato na entrada e na saída.
 *
 * <p>É um DTO só para os dois sentidos porque aqui, ao contrário do perfil, não existe
 * campo que o servidor decida: as cinco escolhas são do usuário e nenhuma delas tem
 * versão "somente leitura". Dois records idênticos seriam duas cópias a manter.
 *
 * <p>Os cinco campos são obrigatórios, e isso é a regra da SUBSTITUIÇÃO valendo: o
 * endpoint troca o conjunto inteiro. Aceitar campo ausente como "não mexe" faria dois
 * dispositivos com telas diferentes se sobrescreverem pela metade, e a pessoa veria uma
 * preferência voltar sozinha sem entender por quê.
 */
public record PreferenciasDto(
        @NotNull TamanhoFonte tamanhoFonte,
        @NotNull Tema tema,
        @NotNull Boolean reduzirMovimento,
        @NotNull Boolean altoContraste,
        @NotNull Boolean reduzirTransparencia) {

    public static PreferenciasDto de(Preferencias preferencias) {
        return new PreferenciasDto(
                preferencias.getTamanhoFonte(),
                preferencias.getTema(),
                preferencias.isReduzirMovimento(),
                preferencias.isAltoContraste(),
                preferencias.isReduzirTransparencia());
    }

    /** Escreve na instância já gerenciada, para o dirty checking cuidar do UPDATE. */
    public void aplicarEm(Preferencias preferencias) {
        preferencias.setTamanhoFonte(tamanhoFonte);
        preferencias.setTema(tema);
        preferencias.setReduzirMovimento(reduzirMovimento);
        preferencias.setAltoContraste(altoContraste);
        preferencias.setReduzirTransparencia(reduzirTransparencia);
    }

}
