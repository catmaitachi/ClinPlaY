package com.clinplay.api.modules.shared.database;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Mantém o schema do ClinPlaY negando por padrão, sozinho, a cada subida.
 *
 * <p><b>Por que isto existe.</b> No Postgres a RLS é uma chave POR TABELA, desligada em
 * toda tabela nova, e não há como dizer "toda tabela deste schema nasce com RLS". O
 * Hibernate ({@code ddl-auto=update}) cria tabela com um {@code CREATE TABLE} comum, então
 * cada entidade nova nascia desprotegida até alguém lembrar de rodar o bloco do
 * {@code auth-e-supabase.md}. Lembrança não é controle. Este componente roda DEPOIS de o
 * Hibernate criar as tabelas (todo {@code ApplicationRunner} roda com o contexto pronto) e
 * fecha o que estiver aberto.
 *
 * <p><b>Só mexe no que está desprotegido.</b> {@code ALTER TABLE ... ENABLE ROW LEVEL
 * SECURITY} pega lock exclusivo na tabela mesmo quando a RLS já está ligada, e subir uma
 * segunda instância com a primeira atendendo travaria as tabelas por nada. Por isso a
 * subida normal faz uma consulta e mais nada; o {@code ALTER} só acontece na tabela que
 * acabou de nascer.
 *
 * <p>Uma tabela conta como desprotegida se não tem RLS ligada, não tem RLS forçada, ou
 * concede qualquer privilégio aos papéis do navegador ({@code anon} e
 * {@code authenticated}, que recebem a chave publicável que vai no bundle). O Spring não
 * é afetado: ele conecta como {@code postgres}, que tem {@code BYPASSRLS}.
 *
 * <p>Substitui o {@code ProtegerCupons}, que fazia o mesmo para duas tabelas fixas. Quando
 * o projeto migrar para o Flyway, isto vira um callback {@code afterMigrate}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NegacaoPorPadrao implements ApplicationRunner {

    static final String DESPROTEGIDAS = """
            select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = ? and c.relkind in ('r', 'p')
              and (not c.relrowsecurity or not c.relforcerowsecurity
                   or has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
                   or has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE'))
            order by c.relname
            """;

    private final JdbcTemplate jdbc;

    @Value("${spring.jpa.properties.hibernate.default_schema}")
    private String schema;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<String> tabelas = jdbc.queryForList(DESPROTEGIDAS, String.class, schema);
        if (tabelas.isEmpty()) {
            return;
        }
        for (String tabela : tabelas) {
            String alvo = identificador(schema) + "." + identificador(tabela);
            jdbc.execute("revoke all on " + alvo + " from anon, authenticated");
            jdbc.execute("alter table " + alvo + " enable row level security");
            jdbc.execute("alter table " + alvo + " force row level security");
        }
        log.info("Negação por padrão aplicada em {} tabela(s) nova(s) do schema {}: {}", tabelas.size(), schema, tabelas);
    }

    /** Aspas de identificador do Postgres. Os nomes vêm do catálogo, mas aspas custam nada. */
    static String identificador(String nome) {
        return "\"" + nome.replace("\"", "\"\"") + "\"";
    }

}
