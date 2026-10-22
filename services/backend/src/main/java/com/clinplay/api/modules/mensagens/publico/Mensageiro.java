package com.clinplay.api.modules.mensagens.publico;

import java.util.UUID;

/**
 * O serviço genérico de mensagens (decisão do Lucas, 22/10/2026): manda uma mensagem à
 * pessoa pelos contatos que ela tem, por e-mail e por WhatsApp.
 *
 * <p>Duas portas, com regras diferentes:
 * <ul>
 *   <li>{@link #enviarConvite}: para quem ainda não tem conta. Não exige contato confirmado:
 *       usa o e-mail e o telefone que a clínica digitou.</li>
 *   <li>{@link #notificar}: para quem tem conta. Só pelos contatos que a pessoa confirmou
 *       (o e-mail do cadastro; o telefone, pelo código no perfil).</li>
 *   <li>{@link #confirmarContato}: o código de confirmação, para o contato que se confirma.</li>
 * </ul>
 * Os dois são síncronos e não lançam por falha de envio: devolvem o que saiu e o que falhou.
 * Quem chama decide se roda em segundo plano.
 */
public interface Mensageiro {

    ResultadoDoEnvio enviarConvite(ContatoBruto contato, Mensagem mensagem);

    ResultadoDoEnvio notificar(UUID usuarioId, Mensagem mensagem);

    /**
     * O código que confirma um contato, enviado a ele mesmo: como o convite, não exige
     * confirmação (é ela que está sendo feita).
     */
    ResultadoDoEnvio confirmarContato(ContatoBruto contato, Mensagem mensagem);
}
