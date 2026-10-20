package com.clinplay.api.apoio;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Base de todo teste de integração: um Postgres descartável no lugar do Supabase.
 *
 * <p>O container sobe uma vez por execução da suíte (campo estático, iniciado no
 * carregamento da classe) e é compartilhado pelas ITs; cada IT roda em
 * {@code @Transactional} e não deixa rastro. O esboço {@code db/supabase-stub.sql} cria o
 * que o backend toca do Supabase ({@code auth.users}, {@code auth.sessions} e os papéis
 * {@code anon} e {@code authenticated}); o Flyway cria o resto, e
 * {@code db/fixtures/R__fixtures_de_teste.sql} põe as contas que os fluxos usam.
 *
 * <p>As propriedades dinâmicas têm precedência sobre o {@code spring.config.import} do
 * {@code docker/.env}: mesmo com o arquivo do time presente, nenhum teste alcança o banco
 * real ({@link NaoUsaBancoRealIT}). O JWT dos testes vem de
 * {@code SecurityMockMvcRequestPostProcessors.jwt()}, então o endereço do Supabase é
 * inerte.
 */
public abstract class BancoDeTesteIT {

    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:17")
            .withInitScript("db/supabase-stub.sql");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void bancoDescartavel(DynamicPropertyRegistry registro) {
        registro.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registro.add("spring.datasource.username", POSTGRES::getUsername);
        registro.add("spring.datasource.password", POSTGRES::getPassword);
        registro.add("spring.flyway.locations", () -> "classpath:db/migration,classpath:db/fixtures");
        registro.add("SUPABASE_URL", () -> "http://127.0.0.1:9");
    }

}
