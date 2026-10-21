package com.clinplay.api.modules.shared.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * O relógio do servidor, injetável: o "hoje" de um exercício, o prazo de uma cobrança e a
 * sequência de dias dependem da data, e os testes precisam controlá-la (um {@code @Primary}
 * de teste o substitui). Quem precisa do dia da clínica faz
 * {@code LocalDate.now(relogio.withZone(clinica.zona()))}.
 */
@Configuration
public class RelogioConfig {

    @Bean
    Clock relogio() {
        return Clock.systemUTC();
    }
}
