package com.clinplay.api.modules.shared.database;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Rede de segurança do schema: confere, a cada subida, que toda tabela de {@code clinplay}
 * nega por padrão, e recusa subir se alguma não negar.
 *
 * <p><b>Quem protege é a migration.</b> No Postgres a RLS é uma chave POR TABELA,
 * desligada em toda tabela nova. Desde o Flyway, cada {@code CREATE TABLE} vem na mesma
 * migration que o {@code ENABLE}/{@code FORCE ROW LEVEL SECURITY} e o {@code REVOKE}
 * (regra em {@code docs/claude/auth-e-supabase.md}). Antes disto, com o Hibernate criando
 * tabelas, este componente fechava sozinho o que achasse aberto; agora ele só confere,
 * porque corrigir em silêncio esconderia a migration que esqueceu a regra.
 *
 * <p>Uma tabela conta como desprotegida se não tem RLS ligada, não tem RLS forçada, ou
 * concede qualquer privilégio aos papéis do navegador ({@code anon} e
 * {@code authenticated}, que recebem a chave publicável que vai no bundle). O Spring não
 * é afetado: ele conecta como {@code postgres}, que tem {@code BYPASSRLS}.
 *
 * <p>Roda depois do Flyway (todo {@code ApplicationRunner} roda com o contexto pronto) e
 * custa uma consulta ao catálogo, sem lock.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NegacaoPorPadrao implements ApplicationRunner {

    static final String DESPROTEGIDAS = """
            select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = ? and c.relkind in ('r', 'p')
              and c.relname <> 'flyway_schema_history'
              and (not c.relrowsecurity or not c.relforcerowsecurity
                   or has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
                   or has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE'))
            order by c.relname
            """;

    private final JdbcTemplate jdbc;

    @Value("${spring.jpa.properties.hibernate.default_schema}")
    private String schema;

    @Override
    public void run(ApplicationArguments args) {
        List<String> tabelas = jdbc.queryForList(DESPROTEGIDAS, String.class, schema);
        if (tabelas.isEmpty()) {
            return;
        }
        log.error("Tabelas do schema {} sem negação por padrão: {}", schema, tabelas);
        throw new IllegalStateException("O schema " + schema + " tem tabela aberta ao navegador: " + tabelas
                + ". A migration que criou a tabela precisa de ENABLE e FORCE ROW LEVEL SECURITY e do REVOKE de anon e authenticated.");
    }

}
