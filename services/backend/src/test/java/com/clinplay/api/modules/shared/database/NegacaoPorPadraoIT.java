package com.clinplay.api.modules.shared.database;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contra o Postgres real. O DDL do Postgres é transacional: a tabela criada aqui some no
 * rollback do fim do teste, junto com o que o componente fez nela.
 */
@SpringBootTest
@Transactional
class NegacaoPorPadraoIT {

    @Autowired NegacaoPorPadrao negacao;
    @Autowired JdbcTemplate jdbc;

    @Test
    @DisplayName("depois da subida, nenhuma tabela do schema fica desprotegida")
    void subidaDeixaTudoProtegido() {
        assertThat(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).isEmpty();
    }

    @Test
    @DisplayName("tabela que nasce aberta, até com permissão para o navegador, é fechada")
    void fechaTabelaNova() {
        jdbc.execute("create table clinplay.it_negacao_por_padrao (id int)");
        jdbc.execute("grant select on clinplay.it_negacao_por_padrao to anon");
        assertThat(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay"))
                .containsExactly("it_negacao_por_padrao");

        negacao.run(null);

        Map<String, Object> estado = jdbc.queryForMap("""
                select c.relrowsecurity as rls, c.relforcerowsecurity as forcada,
                       has_table_privilege('anon', c.oid, 'SELECT') as anon_le
                from pg_class c join pg_namespace n on n.oid = c.relnamespace
                where n.nspname = 'clinplay' and c.relname = 'it_negacao_por_padrao'""");
        assertThat(estado).containsEntry("rls", true).containsEntry("forcada", true).containsEntry("anon_le", false);
        assertThat(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).isEmpty();
    }

}
