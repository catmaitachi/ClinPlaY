package com.clinplay.api.modules.shared.database;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/**
 * Contra o Postgres descartável, com o schema criado só pelas migrations. O DDL do
 * Postgres é transacional: a tabela criada aqui some no rollback do fim do teste.
 */
@SpringBootTest
@Transactional
class NegacaoPorPadraoIT extends BancoDeTesteIT {

    @Autowired NegacaoPorPadrao negacao;
    @Autowired JdbcTemplate jdbc;

    @Test
    @DisplayName("PLA-A01: o banco criado só pelas migrations não tem tabela desprotegida")
    void subidaDeixaTudoProtegido() {
        assertThat(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).isEmpty();
    }

    @Test
    @DisplayName("tabela criada sem a regra da migration, até com permissão para o navegador, impede a subida")
    void tabelaAbertaImpedeASubida() {
        jdbc.execute("create table clinplay.it_negacao_por_padrao (id int)");
        jdbc.execute("grant select on clinplay.it_negacao_por_padrao to anon");

        assertThatThrownBy(() -> negacao.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("it_negacao_por_padrao");
    }

}
