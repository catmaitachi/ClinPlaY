package com.clinplay.api.modules.shared.database;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
    @DisplayName("tabela aberta: recusa subir citando a tabela, e não altera nada (quem protege é a migration)")
    void recusaSubirComTabelaAberta() {
        when(jdbc.queryForList(NegacaoPorPadrao.DESPROTEGIDAS, String.class, "clinplay")).thenReturn(List.of("clinicas", "rescisoes"));

        assertThatThrownBy(() -> negacao.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("clinicas")
                .hasMessageContaining("rescisoes");
        verify(jdbc, never()).execute(anyString());
    }

}
