package com.clinplay.api.apoio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class NaoUsaBancoRealIT extends BancoDeTesteIT {

    @Value("${spring.datasource.url}") String url;

    @Test
    @DisplayName("a suíte nunca alcança o banco do time, mesmo com o docker/.env preenchido")
    void suiteNuncaAlcancaOBancoDoDesenvolvedor() {
        assertThat(url).matches("jdbc:postgresql://(localhost|127\\.0\\.0\\.1):\\d+/.*").doesNotContain("supabase");
    }

}
