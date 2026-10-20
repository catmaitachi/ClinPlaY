package com.clinplay.api.modules.identidade.dispositivos.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.identidade.dispositivos.models.Dispositivo;
import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.identidade.dispositivos.models.enums.TipoDispositivo;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Uma sessão como a tela de dispositivos a enxerga.
 *
 * <p><b>O {@code User-Agent} cru não está aqui, e não é descuido.</b> Ele é texto escrito
 * por quem abriu a sessão, e o dono da conta o leria na própria tela; o que viaja é
 * {@link DispositivoResponse}, cujos campos saem de listas fechadas.
 *
 * <p>O {@code atual} vem pronto do servidor porque só o servidor sabe, pelo token, de qual
 * sessão a requisição partiu. É o que a tela usa para marcar "este dispositivo" e não
 * oferecer o botão de encerrar nele.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SessaoResponse(
        UUID id,
        boolean atual,
        DispositivoResponse dispositivo,
        String ip,
        Instant criadaEm,
        Instant ultimoAcesso) {

    /** Navegador e sistema são nomes próprios; o texto em volta deles é da tela. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record DispositivoResponse(TipoDispositivo tipo, String navegador, String sistema) {

        static DispositivoResponse de(Dispositivo dispositivo) {
            return new DispositivoResponse(
                    dispositivo.tipo(), dispositivo.navegador(), dispositivo.sistema());
        }

    }

    public static SessaoResponse de(Sessao sessao, UUID sessaoAtual) {
        return new SessaoResponse(
                sessao.id(),
                sessao.id().equals(sessaoAtual),
                DispositivoResponse.de(sessao.dispositivo()),
                sessao.origem().ip(),
                sessao.criadaEm(),
                sessao.ultimoAcesso());
    }

}
