package com.clinplay.api.modules.shared.database;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class NegacaoPorPadraoTest {

    @Mock private JdbcTemplate jdbc;
    @InjectMocks private NegacaoPorPadrao negacao;

    @BeforeEach
    void schema() {
        ReflectionTestUtils.setField(negacao, "schema", "clinplay");
    }

    @Test
    @DisplayName("subida normal, com tudo protegido, só consulta: nenhum ALTER, nenhum lock")
    void nadaAFazer() {
        when(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).thenReturn(List.of());

        negacao.run(null);

        verify(jdbc, never()).execute(anyString());
    }

    @Test
    @DisplayName("tabela nova: tira o acesso do navegador, liga e força a RLS, nesta ordem")
    void protegeTabelaNova() {
        when(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).thenReturn(List.of("clinicas"));

        negacao.run(null);

        InOrder ordem = inOrder(jdbc);
        ordem.verify(jdbc).execute(eq("revoke all on \"clinplay\".\"clinicas\" from anon, authenticated"));
        ordem.verify(jdbc).execute(eq("alter table \"clinplay\".\"clinicas\" enable row level security"));
        ordem.verify(jdbc).execute(eq("alter table \"clinplay\".\"clinicas\" force row level security"));
    }

    @Test
    @DisplayName("nome de tabela entra entre aspas, com aspas internas dobradas")
    void identificador() {
        assertThat(NegacaoPorPadrao.identificador("cupom_planos")).isEqualTo("\"cupom_planos\"");
        assertThat(NegacaoPorPadrao.identificador("a\"b")).isEqualTo("\"a\"\"b\"");
    }

}
