package com.clinplay.api.modules.profiles.publico;

import java.util.UUID;

/**
 * Um motivo de outro módulo para a conta não se desabilitar agora (CLI-A11, CLI-Q3).
 *
 * <p>É a porta pela qual {@code profiles} pergunta sem depender de quem responde: a área
 * clínica já depende deste módulo, e a dependência de volta faria um ciclo. Quem tem um
 * motivo lança a {@code ApiException} que a tela deve mostrar; quem não tem, não faz nada.
 */
public interface VetoDeDesabilitacao {

    void conferir(UUID usuarioId);

}
