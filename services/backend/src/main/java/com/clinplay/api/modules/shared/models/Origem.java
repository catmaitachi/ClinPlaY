package com.clinplay.api.modules.shared.models;

/**
 * De onde uma ação partiu: o endereço IP e o agente (o {@code User-Agent}) de quem a fez.
 *
 * <p>Mora em {@code shared} porque o diagrama de classes a usa em mais de um lugar — hoje
 * na {@code Sessao}, e depois no aceite de {@code Contrato}. Os dois precisam responder à
 * mesma pergunta, e duas cópias do par divergiriam no primeiro campo acrescentado.
 *
 * <p><b>O agente é texto controlado por quem fez a requisição</b>, e por isso nunca deve
 * ser devolvido cru a uma tela nem escrito em log. Quem precisa exibir algo a partir dele
 * deriva um valor de uma lista fechada, como faz {@code Dispositivo}.
 *
 * @param ip endereço IP, ou {@code null} quando não foi registrado
 * @param agente o {@code User-Agent} recebido, ou {@code null} quando não foi registrado
 */
public record Origem(String ip, String agente) {
}
