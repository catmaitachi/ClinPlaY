package com.clinplay.api.modules.identidade.dispositivos;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.identidade.dispositivos.models.enums.TipoDispositivo;
import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;

/**
 * O {@link SessaoRepository} contra o {@code auth.sessions} de verdade, que é onde moram as
 * três premissas que nenhum dublê confirma: que as colunas existem com esses nomes, que as
 * datas voltam no fuso certo (uma delas é {@code timestamp} sem fuso) e que a conexão do
 * backend tem permissão de APAGAR linha no schema do GoTrue.
 *
 * <p><b>Não deixa rastro.</b> Roda dentro de {@code @Transactional}, que o Spring desfaz no
 * fim de cada teste. As sessões são inseridas pelo teste, para uma credencial de
 * {@code auth.users} que NÃO tem sessão aberta — assim o {@code encerrarOutras} não chega
 * perto do login de ninguém, nem dentro da transação.
 *
 * <p>Precisa de {@code docker/.env} apontando para um Supabase de pé, como os outros
 * {@code *IT}. Rode com {@code ./mvnw test -Dtest=SessaoRepositoryIT}.
 */
@SpringBootTest
@Transactional
class SessaoRepositoryIT extends BancoDeTesteIT {

    private static final String CHROME_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            + "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

    @Autowired
    private SessaoRepository sessoes;

    @Autowired
    private JdbcClient jdbc;

    private UUID credencialSemSessao() {
        List<UUID> livres = jdbc.sql("""
                        select a.id from auth.users a
                        where not exists (select 1 from auth.sessions s where s.user_id = a.id)
                        limit 1
                        """)
                .query(UUID.class)
                .list();

        assertTrue(!livres.isEmpty(),
                "Precisa de uma credencial em auth.users sem nenhuma sessão aberta");
        return livres.getFirst();
    }

    /**
     * Insere como o GoTrue insere: {@code refreshed_at} em UTC sem fuso, e as outras duas
     * como {@code timestamptz}. É essa mistura que a leitura precisa desfazer.
     */
    private UUID abrirSessao(UUID usuario, String agente, String ip) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                        insert into auth.sessions (id, user_id, created_at, updated_at, refreshed_at, user_agent, ip)
                        values (:id, :usuario, now() - interval '1 day', now() - interval '1 hour',
                                (now() at time zone 'utc'), :agente, cast(:ip as inet))
                        """)
                .param("id", id)
                .param("usuario", usuario)
                .param("agente", agente)
                .param("ip", ip)
                .update();
        return id;
    }

    @Test
    @DisplayName("lista com IP sem máscara, aparelho deduzido e último acesso no fuso certo")
    void listaDoGoTrue() {
        UUID usuario = credencialSemSessao();
        UUID id = abrirSessao(usuario, CHROME_WINDOWS, "200.10.20.30");

        List<Sessao> lista = sessoes.listarDoUsuario(usuario);

        assertThat(lista).singleElement().satisfies(sessao -> {
            assertThat(sessao.id()).isEqualTo(id);
            assertThat(sessao.origem().ip()).isEqualTo("200.10.20.30");
            assertThat(sessao.dispositivo().tipo()).isEqualTo(TipoDispositivo.COMPUTADOR);
            assertThat(sessao.criadaEm())
                    .isCloseTo(Instant.now().minus(1, ChronoUnit.DAYS), within(1, ChronoUnit.MINUTES));
            /* O teste que pega o fuso: `refreshed_at` é a mais recente das três, e é a
               coluna sem fuso. Lida pelo JDBC como timestamp, sairia deslocada pelo fuso da
               JVM; pelo epoch, bate com agora. */
            assertThat(sessao.ultimoAcesso()).isCloseTo(Instant.now(), within(1, ChronoUnit.MINUTES));
        });
    }

    @Test
    @DisplayName("encerrar apaga a linha do GoTrue, e a sessão deixa de estar ativa")
    void encerrarApaga() {
        UUID usuario = credencialSemSessao();
        UUID id = abrirSessao(usuario, CHROME_WINDOWS, "200.10.20.30");

        assertThat(sessoes.estaAtiva(id, usuario)).isTrue();

        /* Esta linha é a que confirma a PERMISSÃO: a conexão do backend precisa poder
           apagar em auth.sessions. */
        assertThat(sessoes.encerrar(id, usuario)).isTrue();

        assertThat(sessoes.estaAtiva(id, usuario)).isFalse();
        assertThat(sessoes.encerrar(id, usuario)).as("encerrar de novo não acha nada").isFalse();
    }

    @Test
    @DisplayName("a sessão só é alcançável pelo próprio dono")
    void soODono() {
        UUID usuario = credencialSemSessao();
        UUID id = abrirSessao(usuario, CHROME_WINDOWS, "200.10.20.30");
        UUID outraConta = UUID.randomUUID();

        assertThat(sessoes.estaAtiva(id, outraConta)).isFalse();
        assertThat(sessoes.encerrar(id, outraConta)).isFalse();
        assertThat(sessoes.estaAtiva(id, usuario)).as("e continua de pé").isTrue();
    }

    @Test
    @DisplayName("encerrar as outras poupa exatamente a sessão informada")
    void encerrarOutras() {
        UUID usuario = credencialSemSessao();
        UUID mantida = abrirSessao(usuario, CHROME_WINDOWS, "200.10.20.30");
        abrirSessao(usuario, null, null);
        abrirSessao(usuario, "Dart/3.9 (dart:io)", "2001:db8::1");

        assertThat(sessoes.encerrarOutras(usuario, mantida)).isEqualTo(2);

        assertThat(sessoes.listarDoUsuario(usuario))
                .extracting(Sessao::id)
                .containsExactly(mantida);
    }

    @Test
    @DisplayName("IPv6 também sai sem máscara, e agente e IP ausentes não quebram a leitura")
    void camposOpcionais() {
        UUID usuario = credencialSemSessao();
        abrirSessao(usuario, null, "2001:db8::1");

        assertThat(sessoes.listarDoUsuario(usuario)).singleElement().satisfies(sessao -> {
            assertThat(sessao.origem().ip()).isEqualTo("2001:db8::1");
            assertThat(sessao.dispositivo().tipo()).isEqualTo(TipoDispositivo.DESCONHECIDO);
        });
    }

}
