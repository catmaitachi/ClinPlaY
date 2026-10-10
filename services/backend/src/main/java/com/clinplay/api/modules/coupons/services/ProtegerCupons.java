package com.clinplay.api.modules.coupons.services;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;

/** Executado após o Hibernate criar as tabelas, na inicialização da aplicação. */
@Component @RequiredArgsConstructor
public class ProtegerCupons implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    @Override @Transactional
    public void run(ApplicationArguments args) {
        for (String tabela : new String[]{"cupons", "cupom_planos"}) {
            jdbc.execute("revoke all on clinplay." + tabela + " from anon, authenticated");
            jdbc.execute("alter table clinplay." + tabela + " enable row level security");
            jdbc.execute("alter table clinplay." + tabela + " force row level security");
        }
    }
}
