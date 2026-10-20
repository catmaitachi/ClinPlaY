package com.clinplay.api.modules.profiles;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import jakarta.persistence.EntityManager;

/**
 * Confere, contra o banco de verdade, o que nenhum teste de unidade alcança: se o
 * {@code ddl-auto=update} criou as colunas desta task com os defaults certos.
 *
 * <p>É só LEITURA, em {@code information_schema}. Não insere nem apaga linha nenhuma —
 * a tabela é de usuários reais.
 *
 * <p>Precisa de {@code docker/.env} apontando para um Supabase de pé, como o
 * {@code ApiApplicationTests} que já existia.
 */
@SpringBootTest
class SchemaContaIT extends BancoDeTesteIT {

    @Autowired
    private EntityManager em;

    @SuppressWarnings("unchecked")
    private List<Object[]> colunas() {
        return em.createNativeQuery("""
                select column_name, data_type, is_nullable, column_default
                from information_schema.columns
                where table_schema = 'clinplay' and table_name = 'usuarios'
                  and (column_name = 'desabilitado_em' or column_name like 'pref\\_%')
                order by column_name
                """).getResultList();
    }

    @Test
    @DisplayName("as seis colunas de conta e preferência existem")
    void colunasCriadas() {
        List<String> nomes = colunas().stream().map(linha -> (String) linha[0]).toList();

        assertThat(nomes).containsExactly(
                "desabilitado_em",
                "pref_alto_contraste",
                "pref_reduzir_movimento",
                "pref_reduzir_transparencia",
                "pref_tamanho_fonte",
                "pref_tema");
    }

    @Test
    @DisplayName("desabilitado_em é anulável: é a ausência dela que diz 'conta em uso'")
    void desabilitadoEmAnulavel() {
        Object[] coluna = colunas().stream()
                .filter(linha -> "desabilitado_em".equals(linha[0]))
                .findFirst()
                .orElseThrow();

        assertThat((String) coluna[1]).isEqualTo("date");
        assertThat((String) coluna[2]).isEqualTo("YES");
    }

    @Test
    @DisplayName("as cinco de preferência nasceram NOT NULL COM default")
    void preferenciasComDefault() {
        List<Object[]> prefs = colunas().stream()
                .filter(linha -> ((String) linha[0]).startsWith("pref_"))
                .toList();

        assertThat(prefs).hasSize(5);
        /* O default em SQL é o que permite adicionar coluna `not null` a uma tabela que
           já tem linhas. Sem ele o Postgres recusa o ALTER e o backend não sobe — o
           risco que esta task carregava e que só o banco real podia confirmar. */
        prefs.forEach(coluna -> {
            assertThat((String) coluna[2]).as("is_nullable de %s", coluna[0]).isEqualTo("NO");
            assertThat((String) coluna[3]).as("default de %s", coluna[0]).isNotNull();
        });
    }

    @Test
    @DisplayName("o filtro de linha apagada continua na entidade")
    void restricaoDeSoftDeletePresente() {
        /* Não é conferência de schema, é a premissa do desenho de duas etapas: se
           alguém tirar o @SQLRestriction, desabilitar poderia voltar a escrever em
           deletadoEm sem quebrar nada visivelmente, e a conta sumiria da reativação. */
        var restricao = com.clinplay.api.modules.profiles.models.Usuario.class
                .getAnnotation(org.hibernate.annotations.SQLRestriction.class);

        assertThat(restricao).isNotNull();
        assertThat(restricao.value()).isEqualTo("deletado_em is null");
    }

}
