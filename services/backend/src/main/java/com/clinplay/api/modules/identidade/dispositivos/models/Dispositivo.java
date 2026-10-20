package com.clinplay.api.modules.identidade.dispositivos.models;

import com.clinplay.api.modules.identidade.dispositivos.models.enums.TipoDispositivo;

/**
 * O aparelho de uma sessão, como a pessoa o reconhece: "Chrome no Windows", "Safari no
 * iOS".
 *
 * <p><b>Os três campos saem de listas fechadas, e esse é o ponto de segurança.</b> O
 * {@code User-Agent} é escrito por quem abriu a sessão — inclusive por quem invadiu a
 * conta —, e devolvê-lo cru faria da tela de dispositivos um lugar para injetar texto
 * diante do dono. Aqui ele só é LIDO: o que sai é sempre um dos nomes escritos abaixo, ou
 * {@code null}.
 *
 * <p>A detecção é deliberadamente rasa, sem biblioteca: a pergunta é "que aparelho é
 * este?", não "que versão exata do navegador". Um agente que não se encaixa vira
 * {@link TipoDispositivo#DESCONHECIDO}, que a tela sabe desenhar.
 *
 * @param tipo categoria do aparelho, para o ícone
 * @param navegador nome do navegador, ou {@code null} quando não reconhecido
 * @param sistema nome do sistema operacional, ou {@code null} quando não reconhecido
 */
public record Dispositivo(TipoDispositivo tipo, String navegador, String sistema) {

    public static final Dispositivo DESCONHECIDO =
            new Dispositivo(TipoDispositivo.DESCONHECIDO, null, null);

    public static Dispositivo de(String agente) {
        if (agente == null || agente.isBlank()) {
            return DESCONHECIDO;
        }

        String sistema = sistemaDe(agente);
        return new Dispositivo(tipoDe(sistema, agente), navegadorDe(agente), sistema);
    }

    /*
     * A ORDEM dos testes é a regra, porque os agentes se imitam: o do iPhone diz "like Mac
     * OS X", e o do Android diz "Linux". Testar macOS ou Linux primeiro classificaria todo
     * celular como computador.
     */
    private static String sistemaDe(String agente) {
        if (contem(agente, "iPhone", "iPod")) {
            return "iOS";
        }
        if (agente.contains("iPad")) {
            return "iPadOS";
        }
        if (agente.contains("Android")) {
            return "Android";
        }
        if (agente.contains("Windows")) {
            return "Windows";
        }
        if (agente.contains("CrOS")) {
            return "ChromeOS";
        }
        if (contem(agente, "Macintosh", "Mac OS X")) {
            return "macOS";
        }
        if (agente.contains("Linux")) {
            return "Linux";
        }
        return null;
    }

    /** Android não separa celular de tablet pelo nome do sistema, só pelo token "Mobile". */
    private static TipoDispositivo tipoDe(String sistema, String agente) {
        if (sistema == null) {
            return TipoDispositivo.DESCONHECIDO;
        }
        return switch (sistema) {
            case "iOS" -> TipoDispositivo.CELULAR;
            case "iPadOS" -> TipoDispositivo.TABLET;
            case "Android" -> agente.contains("Mobile")
                    ? TipoDispositivo.CELULAR
                    : TipoDispositivo.TABLET;
            default -> TipoDispositivo.COMPUTADOR;
        };
    }

    /*
     * Mesma armadilha, mais funda: o agente do Edge contém "Chrome/" e "Safari/", o do
     * Chrome contém "Safari/", e o do Opera e o do Samsung Internet contêm "Chrome/". Quem
     * se disfarça de outro é testado antes do original.
     */
    private static String navegadorDe(String agente) {
        if (contem(agente, "Edg/", "EdgA/", "EdgiOS/")) {
            return "Edge";
        }
        if (contem(agente, "OPR/", "OPiOS/")) {
            return "Opera";
        }
        if (agente.contains("SamsungBrowser/")) {
            return "Samsung Internet";
        }
        if (contem(agente, "Firefox/", "FxiOS/")) {
            return "Firefox";
        }
        if (contem(agente, "Chrome/", "CriOS/", "Chromium/")) {
            return "Chrome";
        }
        if (agente.contains("Safari/")) {
            return "Safari";
        }
        return null;
    }

    private static boolean contem(String agente, String... trechos) {
        for (String trecho : trechos) {
            if (agente.contains(trecho)) {
                return true;
            }
        }
        return false;
    }

}
