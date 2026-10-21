package com.clinplay.api.modules.folha;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * A folha de pagamento de ponta a ponta, pela API, contra o Postgres de verdade: o que só o
 * banco responde (a trava do contracheque, a unicidade da competência, as cascatas e a RLS
 * das tabelas novas).
 *
 * <p>Mesmo contrato do {@code AreaClinicaIT}: cada teste roda numa transação desfeita no
 * fim, as identidades são dois fisioterapeutas que já existem (usados só como autor), e sem
 * eles o teste é pulado, não reprovado.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class FolhaDePagamentoIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private UUID dono;
    private UUID colega;
    private final String competencia = YearMonth.now(ZoneId.of("America/Sao_Paulo")).toString();
    /** Os testes que conferem valores usam um mês fixo: a tabela do INSS e do IRRF é a da competência (RF26). */
    private static final String OUTUBRO_2026 = "2026-10";

    @BeforeEach
    void identidades() {
        List<UUID> fisios = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.fisioterapeutas f on f.id = u.id
                where u.deletado_em is null order by u.id limit 2""", (rs, n) -> rs.getObject(1, UUID.class));
        assertTrue(fisios.size() == 2, "Requer dois fisioterapeutas com perfil");
        dono = fisios.get(0);
        colega = fisios.get(1);
    }

    // ---------------------------------------------------------------- apoio

    private static RequestPostProcessor fisio(UUID id) {
        return jwt().jwt(j -> j.subject(id.toString())).authorities(new SimpleGrantedAuthority("ROLE_FISIOTERAPEUTA"));
    }

    private String chamar(MockHttpServletRequestBuilder req, UUID quem, int status) throws Exception {
        MvcResult r = mvc.perform(req.with(fisio(quem))).andReturn();
        String corpo = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus()).as("%s %s -> %s", req.buildRequest(null).getMethod(),
                req.buildRequest(null).getRequestURI(), corpo).isEqualTo(status);
        em.flush();
        em.clear();
        return corpo;
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req, String corpo) {
        return req.contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    private static <T> T ler(String corpo, String caminho) {
        return JsonPath.read(corpo, caminho);
    }

    private static double numero(String corpo, String caminho) {
        return ((Number) JsonPath.read(corpo, caminho)).doubleValue();
    }

    private static String cnpj() {
        int[] d = new int[14];
        for (int i = 0; i < 12; i++) d[i] = ThreadLocalRandom.current().nextInt(10);
        d[12] = dv(d, new int[] {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2});
        d[13] = dv(d, new int[] {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2});
        StringBuilder sb = new StringBuilder();
        for (int x : d) sb.append(x);
        return sb.toString();
    }

    private static int dv(int[] d, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) soma += d[i] * pesos[i];
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

    /** O dono cria a clínica, a torna pública, e o colega entra por pedido aprovado (sem permissão nenhuma). */
    private String clinica() throws Exception {
        String tag = "it-folha-" + UUID.randomUUID().toString().substring(0, 8);
        String dados = """
                {"nome":"Clínica Folha IT","cnpj":"%s","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia"%s}
                """;
        String cnpj = cnpj();
        String criada = chamar(json(post("/api/clinicas"), dados.formatted(cnpj, tag, "")), dono, 201);
        String clinicaId = ler(criada, "$.id");
        chamar(json(put("/api/clinicas/" + clinicaId), dados.formatted(cnpj, tag, ",\"publica\":true")), dono, 200);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + clinicaId + "\"}"), colega, 201);
        String aoVivo = chamar(get("/api/clinicas/" + clinicaId + "/ao-vivo"), dono, 200);
        List<String> ids = ler(aoVivo, "$.solicitacoes[?(@.tipo == 'PROFISSIONAL')].id");
        chamar(post("/api/clinicas/" + clinicaId + "/solicitacoes/" + ids.getFirst() + "/aprovar"), dono, 204);
        return clinicaId;
    }

    private String vinculoDe(String clinicaId, UUID pessoa) throws Exception {
        String painel = chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200);
        List<String> ids = ler(painel, "$.equipe[?(@.id == '" + pessoa + "')].vinculoId");
        return ids.getFirst();
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("contrato, folha e descontos: do cadastro ao líquido, com as recusas no caminho")
    void cicloDaFolha() throws Exception {
        String clinicaId = clinica();
        String base = "/api/clinicas/" + clinicaId;
        String vinculoDono = vinculoDe(clinicaId, dono);

        String lista = chamar(get(base + "/contratos"), dono, 200);
        assertThat((List<?>) ler(lista, "$")).as("a equipe inteira, com e sem contrato").hasSize(2);

        chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + OUTUBRO_2026 + "\"}"), dono, 409);

        String contrato = chamar(json(put(base + "/contratos/" + vinculoDono),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":3000.00,\"admissao\":\"2024-03-01\"}"), dono, 200);
        assertThat(numero(contrato, "$.contrato.salarioBase")).isEqualTo(3000.0);

        String folha = chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + OUTUBRO_2026 + "\"}"), dono, 201);
        List<String> contracheques = ler(folha, "$.contracheques[*].id");
        assertThat(contracheques).as("só quem tem contrato entra").hasSize(1);
        String cc = contracheques.getFirst();
        /* RF26: o líquido já sai sem o INSS (3.000 × 12% − 111,40); o IRRF a redução de 2026 zera. */
        assertThat(numero(folha, "$.contracheques[0].valorLiquido")).isEqualTo(2751.40);
        assertThat(numero(folha, "$.contracheques[0].calculo.inss.valor")).isEqualTo(248.60);
        assertThat(numero(folha, "$.totais.fgts")).isEqualTo(240.0);
        chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + OUTUBRO_2026 + "\"}"), dono, 200);

        String descontos = base + "/contracheques/" + cc + "/descontos";
        String comFalta = chamar(json(post(descontos),
                "{\"categoria\":\"FALTA_INJUSTIFICADA\",\"descricao\":null,\"tipo\":\"PERCENTUAL\",\"valor\":100,\"quantidade\":2}"),
                dono, 201);
        /* 200 de faltas, e o INSS de 2.800: 227,68. */
        assertThat(numero(comFalta, "$.totalDescontos")).isEqualTo(427.68);
        assertThat(numero(comFalta, "$.valorLiquido")).isEqualTo(2572.32);
        String faltaId = ler(comFalta, "$.lancamentos[0].id");

        String estouro = chamar(json(post(descontos),
                "{\"categoria\":\"ADIANTAMENTO_SALARIAL\",\"descricao\":null,\"tipo\":\"FIXO\",\"valor\":2900,\"quantidade\":1}"),
                dono, 409);
        assertThat((String) ler(estouro, "$.codigo")).isEqualTo("DESCONTO_EXCEDE_PROVENTOS");
        assertThat((String) ler(estouro, "$.mensagem")).contains("2.572,32");

        String editada = chamar(json(put(descontos + "/" + faltaId),
                "{\"categoria\":\"FALTA_INJUSTIFICADA\",\"descricao\":\"dias 12 a 14\",\"tipo\":\"PERCENTUAL\",\"valor\":100,\"quantidade\":3}"),
                dono, 200);
        /* 300 de faltas e o INSS de 2.700: 218,68. */
        assertThat(numero(editada, "$.totalDescontos")).isEqualTo(518.68);

        String comAdiantamento = chamar(json(post(descontos),
                "{\"categoria\":\"ADIANTAMENTO_SALARIAL\",\"descricao\":null,\"tipo\":\"FIXO\",\"valor\":1000,\"quantidade\":1}"),
                dono, 201);
        assertThat(numero(comAdiantamento, "$.valorLiquido")).isEqualTo(1481.32);

        /* Com R$ 1.000 a falta vira 100 (ela é percentual do dia), mas o adiantamento continua
           1.000 fixo: 1.100 de descontos num salário de 1.000. */
        String reducao = chamar(json(put(base + "/contratos/" + vinculoDono),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":1000.00,\"admissao\":\"2024-03-01\"}"), dono, 409);
        assertThat((String) ler(reducao, "$.codigo")).isEqualTo("LIQUIDO_NEGATIVO");

        String reajuste = chamar(json(put(base + "/contratos/" + vinculoDono),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":4500.00,\"admissao\":\"2024-03-01\"}"), dono, 200);
        assertThat(numero(reajuste, "$.contrato.salarioBase")).isEqualTo(4500.0);
        String relida = chamar(get(base + "/folhas/" + ler(folha, "$.id")), dono, 200);
        /* 4.500 menos três faltas (450), o adiantamento (1.000) e o INSS de 4.050 (374,60). */
        assertThat(numero(relida, "$.contracheques[0].valorLiquido")).as("o reajuste refaz a folha aberta").isEqualTo(2675.40);

        String semFalta = chamar(delete(descontos + "/" + faltaId), dono, 200);
        /* 4.500 − 1.000 − 431,51 de INSS. */
        assertThat(numero(semFalta, "$.valorLiquido")).isEqualTo(3068.49);

        chamar(delete(base + "/contratos/" + vinculoDono), dono, 409);

        /* RF28: fechar grava o salário de cada contracheque e trava a folha. */
        String folhaId = ler(folha, "$.id");
        chamar(post(base + "/folhas/" + folhaId + "/fechamento"), colega, 403);
        String fechamento = chamar(post(base + "/folhas/" + folhaId + "/fechamento"), dono, 200);
        assertThat((Boolean) ler(fechamento, "$.fechada")).isTrue();
        assertThat(numero(fechamento, "$.contracheques[0].valorLiquido")).isEqualTo(3068.49);
        assertThat(jdbc.queryForObject("select salario_no_fechamento from clinplay.contracheques where id = ?::uuid",
                BigDecimal.class, cc)).isEqualByComparingTo("4500.00");
        String deNovo = chamar(post(base + "/folhas/" + folhaId + "/fechamento"), dono, 409);
        assertThat((String) ler(deNovo, "$.codigo")).isEqualTo("FOLHA_FECHADA");

        String fechada = chamar(json(post(descontos),
                "{\"categoria\":\"ATRASO\",\"descricao\":null,\"tipo\":\"PERCENTUAL\",\"valor\":100,\"quantidade\":1}"), dono, 409);
        assertThat((String) ler(fechada, "$.codigo")).isEqualTo("FOLHA_FECHADA");

        /* O reajuste depois do fechamento não mexe no mês fechado: nem no salário, nem no líquido. */
        chamar(json(put(base + "/contratos/" + vinculoDono),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":9000.00,\"admissao\":\"2024-03-01\"}"), dono, 200);
        String depois = chamar(get(base + "/folhas/" + folhaId), dono, 200);
        assertThat(numero(depois, "$.contracheques[0].salarioBase")).isEqualTo(4500.0);
        assertThat(numero(depois, "$.contracheques[0].valorLiquido")).isEqualTo(3068.49);

        /* RF29: o comprovante em PDF, só para quem administra a folha. */
        MvcResult pdf = mvc.perform(get(base + "/contracheques/" + cc + "/pdf").with(fisio(dono))).andReturn();
        assertThat(pdf.getResponse().getStatus()).isEqualTo(200);
        assertThat(pdf.getResponse().getContentType()).isEqualTo("application/pdf");
        assertThat(pdf.getResponse().getHeader("Content-Disposition")).contains("contracheque-2026-10");
        assertThat(new String(pdf.getResponse().getContentAsByteArray(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        chamar(get(base + "/contracheques/" + cc + "/pdf"), colega, 403);

        List<String> eventos = jdbc.queryForList("""
                select acao || coalesce(' ' || alvo_nome, '') from clinplay.eventos_historico
                where clinica_id = ?::uuid and (acao like '%folha%' or acao like '%contrato%')""", String.class, clinicaId);
        assertThat(eventos).isNotEmpty().noneMatch(e -> e.contains("R$") || e.toLowerCase().contains("falta"));
    }

    @Test
    @DisplayName("a folha é de quem tem a permissão: sem ela 403, de fora 404, e o contracheque de outra clínica não existe")
    void fronteira() throws Exception {
        String clinicaId = clinica();
        String base = "/api/clinicas/" + clinicaId;
        String vinculoColega = vinculoDe(clinicaId, colega);

        chamar(get(base + "/folhas"), colega, 403);
        chamar(get(base + "/contratos"), colega, 403);

        chamar(json(put(base + "/profissionais/" + vinculoColega + "/permissoes"), "{\"permissoes\":[\"FOLHA\"]}"), dono, 200);
        chamar(json(put(base + "/contratos/" + vinculoColega),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":2500.00,\"admissao\":\"2024-03-01\"}"), colega, 200);
        String folha = chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + competencia + "\"}"), colega, 201);
        String cc = ler(folha, "$.contracheques[0].id");

        String outra = clinica();
        chamar(json(post("/api/clinicas/" + outra + "/contracheques/" + cc + "/descontos"),
                "{\"categoria\":\"ATRASO\",\"descricao\":null,\"tipo\":\"PERCENTUAL\",\"valor\":100,\"quantidade\":1}"), dono, 404);
        chamar(get(base + "/folhas"), UUID.randomUUID(), 404);
        chamar(get("/api/clinicas/" + outra + "/contracheques/" + cc + "/pdf"), dono, 404);
        chamar(post("/api/clinicas/" + outra + "/folhas/" + ler(folha, "$.id") + "/fechamento"), dono, 404);
    }

    @Test
    @DisplayName("benefícios e adicionais (RF24): somam nos proventos, e o que sustenta os descontos não sai")
    void proventos() throws Exception {
        String clinicaId = clinica();
        String base = "/api/clinicas/" + clinicaId;
        chamar(json(put(base + "/contratos/" + vinculoDe(clinicaId, dono)),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":3000.00,\"admissao\":\"2024-03-01\"}"), dono, 200);
        String folha = chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + OUTUBRO_2026 + "\"}"), dono, 201);
        String cc = base + "/contracheques/" + ler(folha, "$.contracheques[0].id");

        String comHoraExtra = chamar(json(post(cc + "/proventos"),
                "{\"categoria\":\"HORA_EXTRA\",\"descricao\":null,\"tipo\":\"PERCENTUAL\",\"valor\":150,\"quantidade\":10}"),
                dono, 201);
        assertThat(numero(comHoraExtra, "$.totalProventos")).isEqualTo(3204.55);
        String horaExtra = ler(comHoraExtra, "$.lancamentos[0].id");

        chamar(json(post(cc + "/descontos"),
                "{\"categoria\":\"VALE_TRANSPORTE\",\"descricao\":null,\"tipo\":\"FIXO\",\"valor\":200,\"quantidade\":1}"),
                dono, 400);

        String comAdiantamento = chamar(json(post(cc + "/descontos"),
                "{\"categoria\":\"ADIANTAMENTO_SALARIAL\",\"descricao\":null,\"tipo\":\"FIXO\",\"valor\":2900,\"quantidade\":1}"),
                dono, 201);
        /* 3.204,55 − 2.900 − 273,15 de INSS (a hora extra é salário e entra na base). */
        assertThat(numero(comAdiantamento, "$.valorLiquido")).isEqualTo(31.40);
        assertThat(numero(comAdiantamento, "$.calculo.remuneracao")).isEqualTo(3204.55);

        String recusa = chamar(delete(cc + "/proventos/" + horaExtra), dono, 409);
        assertThat((String) ler(recusa, "$.codigo")).isEqualTo("LIQUIDO_NEGATIVO");
        chamar(delete(cc + "/descontos/" + horaExtra), dono, 404);
    }

    @Test
    @DisplayName("rescisão (RF27): simular não grava, registrar encerra o contrato e tira o mês da folha, desfazer devolve")
    void rescisao() throws Exception {
        String clinicaId = clinica();
        String base = "/api/clinicas/" + clinicaId;
        String vinculo = vinculoDe(clinicaId, dono);
        chamar(json(put(base + "/contratos/" + vinculo),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":3000.00,\"admissao\":\"2024-03-01\"}"), dono, 200);
        String folha = chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + competencia + "\"}"), dono, 201);
        String folhaId = ler(folha, "$.id");
        String hoje = java.time.LocalDate.now(ZoneId.of("America/Sao_Paulo")).toString();
        String corpo = "{\"desligamentoEm\":\"" + hoje + "\",\"motivo\":\"SEM_JUSTA_CAUSA\",\"avisoIndenizado\":true,\"saldoFgts\":6000}";

        String simulada = chamar(json(post(base + "/rescisoes/" + vinculo + "/simulacao"), corpo), dono, 200);
        assertThat((Object) ler(simulada, "$.id")).isNull();
        assertThat(numero(simulada, "$.multaRescisoria")).isEqualTo(2400.0);
        assertThat((List<?>) ler(chamar(get(base + "/rescisoes"), dono, 200), "$")).as("simular não grava").isEmpty();

        /* Sem o saldo do extrato, o FGTS é estimado pelo contrato, e não recusado. O valor exato
           depende de hoje; a conta mês a mês está no CalculoDaRescisaoTest. */
        String estimada = chamar(json(post(base + "/rescisoes/" + vinculo + "/simulacao"), "{\"desligamentoEm\":\"" + hoje
                + "\",\"motivo\":\"SEM_JUSTA_CAUSA\",\"avisoIndenizado\":true}"), dono, 200);
        assertThat((Boolean) ler(estimada, "$.saldoFgtsEstimado")).isTrue();
        assertThat(numero(estimada, "$.saldoFgts")).isPositive();
        assertThat(numero(estimada, "$.multaRescisoria")).isCloseTo(numero(estimada, "$.saldoFgts") * 0.4, within(0.01));

        String registrada = chamar(json(put(base + "/rescisoes/" + vinculo), corpo), dono, 200);
        assertThat((Object) ler(registrada, "$.id")).isNotNull();
        assertThat((String) ler(registrada, "$.desligamentoEm")).isEqualTo(hoje);
        assertThat((Boolean) ler(registrada, "$.saldoFgtsEstimado")).as("o saldo do extrato é guardado como tal").isFalse();
        assertThat(jdbc.queryForObject("select saldo_fgts_estimado from clinplay.rescisoes where id = ?::uuid",
                Boolean.class, (String) ler(registrada, "$.id"))).isFalse();

        String contratos = chamar(get(base + "/contratos"), dono, 200);
        List<String> demissoes = ler(contratos, "$[?(@.vinculoId == '" + vinculo + "')].contrato.demissao");
        assertThat(demissoes).containsExactly(hoje);
        String semOMes = chamar(get(base + "/folhas/" + folhaId), dono, 200);
        assertThat((List<?>) ler(semOMes, "$.contracheques")).as("a rescisão paga o mês do desligamento").isEmpty();

        String encerrado = chamar(json(put(base + "/contratos/" + vinculo),
                "{\"cargo\":\"Fisioterapeuta\",\"salarioBase\":9000.00,\"admissao\":\"2024-03-01\"}"), dono, 409);
        assertThat((String) ler(encerrado, "$.codigo")).isEqualTo("CONTRATO_ENCERRADO");
        String semExcluir = chamar(delete(base + "/contratos/" + vinculo), dono, 409);
        assertThat((String) ler(semExcluir, "$.codigo")).as("a rescisão é registro").isEqualTo("CONTRATO_ENCERRADO");

        chamar(delete(base + "/rescisoes/" + vinculo), dono, 204);
        chamar(delete(base + "/rescisoes/" + vinculo), dono, 404);
        String devolvido = chamar(json(post(base + "/folhas"), "{\"competencia\":\"" + competencia + "\"}"), dono, 200);
        assertThat((List<?>) ler(devolvido, "$.contracheques")).as("abrir de novo completa a folha").hasSize(1);

        /* RF28: com o mês fechado, o desligamento nele pagaria os mesmos dias duas vezes. */
        chamar(post(base + "/folhas/" + folhaId + "/fechamento"), dono, 200);
        String noMesFechado = chamar(json(post(base + "/rescisoes/" + vinculo + "/simulacao"), corpo), dono, 409);
        assertThat((String) ler(noMesFechado, "$.codigo")).isEqualTo("DESLIGAMENTO_EM_FOLHA_FECHADA");
    }

    @Test
    @DisplayName("as tabelas da folha nascem com RLS ligada: elas guardam salário")
    void rls() {
        List<Boolean> rls = jdbc.queryForList("""
                select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
                where n.nspname = 'clinplay'
                  and c.relname in ('contratos_trabalho', 'folhas_pagamento', 'contracheques', 'lancamentos_folha',
                                    'rescisoes')""",
                Boolean.class);
        assertThat(rls).hasSize(5).containsOnly(true);
    }

    @Test
    @DisplayName("a categoria não tem CHECK: o ddl-auto não o reescreveria quando o enum crescesse")
    void categoriaSemCheck() {
        List<String> checks = jdbc.queryForList("""
                select pg_get_constraintdef(oid) from pg_constraint
                where conrelid = 'clinplay.lancamentos_folha'::regclass and contype = 'c'""", String.class);
        assertThat(checks).noneMatch(c -> c.contains("categoria"));
    }

}
