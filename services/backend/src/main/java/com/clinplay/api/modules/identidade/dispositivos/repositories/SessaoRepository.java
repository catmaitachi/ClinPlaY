package com.clinplay.api.modules.identidade.dispositivos.repositories;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.shared.models.Origem;

import lombok.RequiredArgsConstructor;

/**
 * O ÚNICO ponto do backend que toca {@code auth.sessions}, a tabela onde o GoTrue guarda
 * as sessões.
 *
 * <p><b>É SQL explícito, e não um {@code JpaRepository}, de propósito.</b> Mapear uma
 * entidade sobre {@code auth.sessions} a colocaria sob o {@code ddl-auto=update}, e o
 * Hibernate passaria a se achar dono de uma tabela do GoTrue — tentaria criar ou alterar
 * colunas lá dentro no próximo boot. O projeto não põe objeto SQL nenhum no schema
 * {@code auth}; aqui só se LÊ e APAGA linha, que é exatamente o que o próprio GoTrue faz
 * no logout.
 *
 * <p><b>Encerrar é apagar a linha</b>, e é o mesmo que o GoTrue faz em
 * {@code POST /logout}: os refresh tokens daquela sessão caem junto, por
 * {@code on delete cascade}, e o aparelho perde a capacidade de renovar o acesso. O
 * access token que ele já tem continua assinado e dentro da validade, e quem o recusa a
 * partir daí é o {@code SessaoAtivaValidator}, consultando {@link #estaAtiva}.
 *
 * <p><b>Dependência do schema do GoTrue, medida:</b> a validação e o encerramento — o que
 * é segurança — usam só {@code id} e {@code user_id}, as colunas mais estáveis da tabela.
 * A listagem usa também {@code ip}, {@code user_agent}, {@code created_at},
 * {@code updated_at} e {@code refreshed_at}; se o GoTrue um dia mudar alguma delas, quebra
 * a TELA, não a proteção. O {@code SessaoRepositoryIT} confere as sete contra o banco.
 */
@Repository
@RequiredArgsConstructor
public class SessaoRepository {

    private final JdbcClient jdbc;

    /**
     * A sessão ainda existe no GoTrue, e é mesmo deste usuário?
     *
     * <p>Roda a cada requisição autenticada, e é uma busca por chave primária. O
     * {@code user_id} na condição não é enfeite: o token é assinado pelo GoTrue e o par já
     * viria coerente, mas a checagem custa zero e não deixa a proteção depender disso.
     */
    public boolean estaAtiva(UUID sessao, UUID usuario) {
        return jdbc.sql("""
                        select exists (
                            select 1 from auth.sessions
                            where id = :sessao and user_id = :usuario
                        )
                        """)
                .param("sessao", sessao)
                .param("usuario", usuario)
                .query(Boolean.class)
                .single();
    }

    /**
     * As sessões abertas do usuário, sem ordem: quem ordena é o serviço, que sabe qual
     * delas é a atual.
     *
     * <p>As datas saem como {@code extract(epoch ...)}, e não como {@code timestamp}, por
     * causa de uma diferença real entre as colunas: {@code created_at} e
     * {@code updated_at} são {@code timestamptz}, mas {@code refreshed_at} é
     * {@code timestamp} sem fuso. Lido pelo JDBC, o sem fuso seria interpretado no fuso da
     * JVM, e o "último acesso" sairia deslocado em três horas num servidor em Brasília. O
     * epoch é calculado dentro do banco e vale igual para os dois tipos.
     *
     * <p>O {@code ip} é {@code inet}; o {@code ::text} funciona também se um dia virar
     * texto, e a máscara de host que ele acrescenta é tirada em {@link #semMascaraDeHost}.
     */
    public List<Sessao> listarDoUsuario(UUID usuario) {
        return jdbc.sql("""
                        select id,
                               ip::text                          as ip,
                               user_agent,
                               extract(epoch from created_at)    as criada_em,
                               extract(epoch from updated_at)    as atualizada_em,
                               extract(epoch from refreshed_at)  as renovada_em
                        from auth.sessions
                        where user_id = :usuario
                        """)
                .param("usuario", usuario)
                .query(SessaoRepository::mapear)
                .list();
    }

    /**
     * Apaga UMA sessão, se ela for deste usuário.
     *
     * <p>O {@code user_id} na condição é a autorização inteira: sem ele, qualquer conta que
     * soubesse o id de uma sessão alheia a derrubaria. E o resultado não distingue "não
     * existe" de "é de outra pessoa" — as duas respostas são {@code false}, para a API não
     * virar um oráculo de ids válidos.
     *
     * @return {@code true} se uma sessão foi encerrada
     */
    public boolean encerrar(UUID sessao, UUID usuario) {
        return jdbc.sql("delete from auth.sessions where id = :sessao and user_id = :usuario")
                .param("sessao", sessao)
                .param("usuario", usuario)
                .update() > 0;
    }

    /**
     * Apaga todas as sessões do usuário menos a informada — o "sair de todos os outros
     * aparelhos". É o mesmo recorte do {@code scope=others} do logout do GoTrue.
     *
     * @return quantas sessões foram encerradas
     */
    public int encerrarOutras(UUID usuario, UUID sessaoMantida) {
        return jdbc.sql("delete from auth.sessions where user_id = :usuario and id <> :mantida")
                .param("usuario", usuario)
                .param("mantida", sessaoMantida)
                .update();
    }

    private static Sessao mapear(ResultSet linha, int numero) throws SQLException {
        Instant criadaEm = instante(linha.getBigDecimal("criada_em"));

        /* O mais recente dos três, e não um `coalesce` no SQL: cada coluna é atualizada
           por um caminho diferente do GoTrue, e nenhuma delas é garantidamente a última. */
        Instant ultimoAcesso = Stream.of(
                        criadaEm,
                        instante(linha.getBigDecimal("atualizada_em")),
                        instante(linha.getBigDecimal("renovada_em")))
                .filter(Objects::nonNull)
                .max(Instant::compareTo)
                .orElse(null);

        return new Sessao(
                linha.getObject("id", UUID.class),
                new Origem(semMascaraDeHost(linha.getString("ip")), linha.getString("user_agent")),
                criadaEm,
                ultimoAcesso);
    }

    private static Instant instante(BigDecimal epochEmSegundos) {
        return epochEmSegundos == null
                ? null
                : Instant.ofEpochMilli(epochEmSegundos.movePointRight(3).longValue());
    }

    /** {@code inet::text} escreve {@code 200.1.2.3/32}; a máscara de um host só é ruído. */
    static String semMascaraDeHost(String ip) {
        if (ip != null && (ip.endsWith("/32") || ip.endsWith("/128"))) {
            return ip.substring(0, ip.lastIndexOf('/'));
        }
        return ip;
    }

}
