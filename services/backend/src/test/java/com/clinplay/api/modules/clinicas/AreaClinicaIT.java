package com.clinplay.api.modules.clinicas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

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
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.apoio.BancoDeTesteIT;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * A área clínica de ponta a ponta pelo contrato do painel ({@code features/clinicas/types.ts}
 * e {@code features/acompanhamentos/types.ts}), contra o Postgres de verdade: as mesmas rotas
 * e as mesmas regras que a demo ({@code lib/demo/servidor.ts}) aplica no navegador.
 *
 * <p>Cada teste roda numa transação desfeita no fim. As identidades são as das fixtures: dois
 * fisioterapeutas (o dono e o colega) e um paciente.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AreaClinicaIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private UUID dono;
    private UUID colega;
    private UUID paciente;
    private final String hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo")).toString();

    @BeforeEach
    void identidades() {
        List<UUID> fisios = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.fisioterapeutas f on f.id = u.id
                where u.deletado_em is null order by u.id limit 2""", (rs, n) -> rs.getObject(1, UUID.class));
        List<UUID> pacientes = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.pacientes p on p.id = u.id
                where u.deletado_em is null order by u.id limit 1""", (rs, n) -> rs.getObject(1, UUID.class));
        assertTrue(fisios.size() == 2 && pacientes.size() == 1, "Requer dois fisioterapeutas e um paciente com perfil");
        dono = fisios.get(0);
        colega = fisios.get(1);
        paciente = pacientes.get(0);
    }

    // ---------------------------------------------------------------- apoio

    private String chamar(MockHttpServletRequestBuilder req, UUID quem, int status) throws Exception {
        String papel = quem.equals(paciente) ? "PACIENTE" : "FISIOTERAPEUTA";
        MvcResult r = mvc.perform(req.with(jwt().jwt(j -> j.subject(quem.toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_" + papel)))).andReturn();
        String corpo = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus()).as("%s %s -> %s", req.buildRequest(null).getMethod(),
                req.buildRequest(null).getRequestURI(), corpo).isEqualTo(status);
        em.flush();
        em.clear();
        return corpo;
    }

    /** Desabilitar lê a sessão do token (IDE-13), que o {@code jwt()} dos outros pedidos não traz. */
    private String desabilitar(UUID quem, int status) throws Exception {
        MvcResult r = mvc.perform(post("/api/me/desabilitar").with(jwt()
                .jwt(j -> j.subject(quem.toString()).claim("session_id", UUID.randomUUID().toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_FISIOTERAPEUTA")))).andReturn();
        String corpo = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus()).as("POST /api/me/desabilitar -> %s", corpo).isEqualTo(status);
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

    private static String dadosDaClinica(String tag, boolean publica) {
        return """
                {"nome":"Clínica IT","cnpj":"","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia","publica":%s}
                """.formatted(tag, publica);
    }

    /** O dono cria e torna pública; o colega e o paciente entram por pedido aprovado. */
    private String clinica() throws Exception {
        String tag = "it-" + UUID.randomUUID().toString().substring(0, 8);
        String criada = chamar(json(post("/api/clinicas"), dadosDaClinica(tag, false)), dono, 201);
        String id = ler(criada, "$.id");
        chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tag, true)), dono, 200);
        for (UUID quem : List.of(colega, paciente)) {
            chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), quem, 201);
        }
        String aoVivo = chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200);
        List<String> pedidos = ler(aoVivo, "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), dono, 204);
        }
        return id;
    }

    private String vinculoDoPaciente(String clinicaId) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200),
                "$.pacientes[?(@.id == '" + paciente + "')].vinculoId");
        return ids.getFirst();
    }

    private String vinculoDoColega(String clinicaId) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + colega + "')].vinculoId");
        return ids.getFirst();
    }

    private String exercicio(String clinicaId, String nome) throws Exception {
        String criado = chamar(json(post("/api/clinicas/" + clinicaId + "/exercicios"), """
                {"nome":"%s","instrucoes":"Sente e estenda o joelho.","cuidados":null,"video":null,"minijogo":"BOLHA",
                 "tempos":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},"acoes":{"ida":"Estenda","volta":""},
                 "intervaloDias":1}""".formatted(nome)), dono, 200);
        return ler(criado, "$.id");
    }

    /** Uma prescrição no corpo de criar o acompanhamento. */
    private static String prescricao(String exercicioId) {
        return """
                {"exercicioId":"%s","objetivo":null,"config":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},"acoes":{"ida":"","volta":""},"intervaloDias":1,
                 "posicao":{"nome":"Sentado","icone":"airline_seat_recline_normal"}}""".formatted(exercicioId);
    }

    /** O dono cria para o paciente (que tem conta), já com um exercício: começa na hora (ACO-A16). */
    private String acompanhamentoAtivo(String clinicaId, String exercicioId) throws Exception {
        return ler(chamar(json(post("/api/clinicas/" + clinicaId + "/acompanhamentos"), """
                {"pacienteVinculoId":"%s","titulo":"Joelho","prescricoes":[%s]}"""
                .formatted(vinculoDoPaciente(clinicaId), prescricao(exercicioId))), dono, 201), "$.id");
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("quem cria a clínica é o responsável: vê todas as seções do painel e a clínica em Minhas clínicas")
    void criarClinica() throws Exception {
        String id = clinica();
        List<String> minhas = ler(chamar(get("/api/me/clinicas"), dono, 200), "$[*].id");
        assertThat(minhas).contains(id);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((Boolean) ler(painel, "$.clinica.cargo.responsavel")).isTrue();
        Map<String, Object> raiz = ler(painel, "$");
        assertThat(raiz).containsKeys("meusAcompanhamentos", "acompanhamentosDaEquipe", "minhaAgenda", "equipe", "pacientes",
                "exercicios", "agendaDaEquipe", "historico", "dados", "folha");
        assertThat((String) ler(painel, "$.dados.responsavel")).isEqualTo("Fisio Um");
        assertThat((Integer) ler(painel, "$.dados.contagens.pacientes")).isEqualTo(1);
        assertThat((List<String>) ler(painel, "$.historico[*].tipo")).contains("CLINICA_CRIADA", "VINCULO_APROVADO");
    }

    @Test
    @DisplayName("o colega sem permissão vê só o que é dele; estranho recebe 404; o paciente não tem painel")
    void fronteira() throws Exception {
        String id = clinica();
        String painel = chamar(get("/api/clinicas/" + id + "/painel"), colega, 200);
        Map<String, Object> raiz = ler(painel, "$");
        assertThat(raiz).containsOnlyKeys("clinica", "meusAcompanhamentos", "minhaAgenda");
        chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculoDoPaciente(id)), colega, 403);
        chamar(get("/api/clinicas/" + UUID.randomUUID() + "/painel"), dono, 404);
        chamar(get("/api/clinicas/" + id + "/painel"), paciente, 404);
        assertThat((List<?>) ler(chamar(get("/api/me/clinicas"), paciente, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("busca de clínica pública, pedido duplicado e a lista de pedidos de quem pediu")
    void buscaEPedidos() throws Exception {
        String tag = "it-busca-" + UUID.randomUUID().toString().substring(0, 6);
        String id = ler(chamar(json(post("/api/clinicas"), dadosDaClinica(tag, false)), dono, 201), "$.id");
        assertThat((List<String>) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[*].id")).doesNotContain(id);
        chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tag, true)), dono, 200);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[*].id")).containsExactly(id);
        // A busca não mostra a clínica a quem já está nela.
        assertThat((List<?>) ler(chamar(get("/api/clinicas/busca?q=" + tag), dono, 200), "$")).isEmpty();

        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, 201);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, 409);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[0].pedidoEnviado")).isTrue();
        assertThat((List<String>) ler(chamar(get("/api/me/solicitacoes"), paciente, 200), "$[*].clinica.id")).containsExactly(id);

        String fila = chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200);
        String pedido = ((List<String>) ler(fila, "$.solicitacoes[*].id")).getFirst();
        chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/recusar"), dono, 204);
        assertThat((List<?>) ler(chamar(get("/api/me/solicitacoes"), paciente, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("os dados da clínica: tag única e CNPJ conferido, com a frase embaixo do campo")
    void dadosDaClinica() throws Exception {
        String id = clinica();
        String tagDeOutra = "it-outra-" + UUID.randomUUID().toString().substring(0, 6);
        chamar(json(post("/api/clinicas"), dadosDaClinica(tagDeOutra, false)), colega, 201);
        String erro = chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tagDeOutra, true)), dono, 400);
        assertThat((String) ler(erro, "$.campos.tag")).isEqualTo("Essa tag já é de outra clínica.");
        erro = chamar(json(post("/api/clinicas"), """
                {"nome":"X","cnpj":"123","tag":"A","uf":"ZZ","cidade":"","especialidade":""}"""), dono, 400);
        Map<String, String> campos = ler(erro, "$.campos");
        assertThat(campos).containsOnlyKeys("nome", "cnpj", "tag", "uf", "cidade", "especialidade");
        chamar(json(post("/api/clinicas"), dadosDaClinica("it-p-" + UUID.randomUUID().toString().substring(0, 6), false)), paciente, 403);
    }

    @Test
    @DisplayName("permissões: só o responsável dá a de profissionais, ninguém mexe no responsável, desativar tira o acesso")
    void permissoesEVinculos() throws Exception {
        String id = clinica();
        String vinculoColega = vinculoDoColega(id);
        String vinculoDono = ((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + dono + "')].vinculoId")).getFirst();

        String detalhe = chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"),
                "{\"permissoes\":[\"PROFISSIONAIS\",\"FOLHA\",\"NAO_EXISTE\"]}"), dono, 200);
        assertThat((List<String>) ler(detalhe, "$.cargo.permissoes")).containsExactly("PROFISSIONAIS", "FOLHA");
        // Com a de profissionais, o colega vê a equipe, mas não mexe no responsável nem em si mesmo.
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoDono + "/permissoes"), "{\"permissoes\":[]}"), colega, 403);
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"), "{\"permissoes\":[]}"), colega, 403);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/" + id + "/profissionais/" + vinculoDono), colega, 200), "$.podeEditar")).isFalse();

        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/desativar"), dono, 204);
        chamar(get("/api/clinicas/" + id + "/painel"), colega, 404);
        assertThat((List<?>) ler(chamar(get("/api/me/clinicas"), colega, 200), "$[?(@.id == '" + id + "')]")).isEmpty();
        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/reativar"), dono, 204);
        chamar(get("/api/clinicas/" + id + "/painel"), colega, 200);

        String vinculoPaciente = vinculoDoPaciente(id);
        chamar(post("/api/clinicas/" + id + "/pacientes/" + vinculoPaciente + "/desativar"), dono, 204);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculoPaciente), dono, 200), "$.ativo")).isFalse();
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.historico[*].tipo"))
                .contains("VINCULO_DESATIVADO", "VINCULO_REATIVADO", "PERMISSAO_ALTERADA");
    }

    @Test
    @DisplayName("convidar paciente cria o paciente sem conta e um link de 30 dias; o mesmo contato reaproveita (CLI-08, CLI-A16)")
    void convite() throws Exception {
        String id = clinica();
        String resposta = chamar(json(post("/api/clinicas/" + id + "/convites"),
                "{\"papel\":\"PACIENTE\",\"nome\":\"Ana Souza\",\"email\":\" Ana@Exemplo.com \"}"), dono, 201);
        String codigo = ler(resposta, "$.codigo");
        assertThat((String) ler(resposta, "$.email")).isEqualTo("ana@exemplo.com");
        assertThat((String) ler(resposta, "$.situacao")).isEqualTo("PENDENTE");
        assertThat((String) ler(resposta, "$.link")).endsWith("/convite/" + codigo);
        assertThat((String) ler(resposta, "$.expiraEm")).isEqualTo(LocalDate.parse(hoje).plusDays(30).toString());

        // O mesmo e-mail não vira outro paciente, e o convite pendente é o mesmo link.
        String deNovo = chamar(json(post("/api/clinicas/" + id + "/convites"),
                "{\"papel\":\"PACIENTE\",\"nome\":\"Ana S.\",\"email\":\"ana@exemplo.com\"}"), dono, 201);
        assertThat((String) ler(deNovo, "$.codigo")).isEqualTo(codigo);
        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((List<?>) ler(painel, "$.pacientes[?(@.nome == 'Ana Souza')]")).hasSize(1);
        assertThat((List<Boolean>) ler(painel, "$.pacientes[?(@.nome == 'Ana Souza')].semConta")).containsExactly(true);
        // Num teste o commit não acontece, então o envio (depois do commit) não sai.
        assertThat((List<String>) ler(painel, "$.pacientes[?(@.nome == 'Ana Souza')].convite")).containsExactly("NAO_ENVIADO");

        String erro = chamar(json(post("/api/clinicas/" + id + "/convites"),
                "{\"papel\":\"PACIENTE\",\"nome\":\"Ana\",\"email\":\"ana\"}"), dono, 400);
        assertThat((String) ler(erro, "$.campos.contato")).isEqualTo("Confira o e-mail.");
        chamar(json(post("/api/clinicas/" + id + "/convites"), "{\"papel\":\"PROFISSIONAL\",\"email\":\"b@exemplo.com\"}"), colega, 403);
    }

    @Test
    @DisplayName("criar para alguém novo espera o paciente e convida; aceitar com a conta liga e começa (ACO-A17, CLI-A03, CLI-A18)")
    void conviteDoAcompanhamento() throws Exception {
        String id = ler(chamar(json(post("/api/clinicas"), dadosDaClinica("it-" + UUID.randomUUID().toString().substring(0, 8), false)),
                dono, 201), "$.id");
        String exercicio = exercicio(id, "Elevação");
        String criado = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"), """
                {"novoPaciente":{"nome":"Paula Teixeira","telefone":"(31) 99876-5432"},"titulo":"Ombro","prescricoes":[%s]}"""
                .formatted(prescricao(exercicio))), dono, 201);
        String acompanhamento = ler(criado, "$.id");
        String codigo = ler(criado, "$.convite.codigo");
        assertThat((String) ler(criado, "$.situacao")).isEqualTo("AGUARDANDO_PACIENTE");
        assertThat((String) ler(criado, "$.convite.telefone")).isEqualTo("31998765432");
        String esperando = chamar(get("/api/acompanhamentos/" + acompanhamento), dono, 200);
        assertThat((Boolean) ler(esperando, "$.prescricoes[0].estado.disponivel")).isFalse();
        assertThat((Boolean) ler(esperando, "$.podeEditar")).isTrue();

        // A página abre sem sessão, sem os títulos (dado de saúde); com a sessão do paciente, com eles.
        String publica = mvc.perform(get("/api/convites/" + codigo)).andReturn().getResponse().getContentAsString();
        assertThat((Integer) ler(publica, "$.esperando")).isEqualTo(1);
        assertThat((List<?>) ler(publica, "$.acompanhamentos")).isEmpty();
        String comSessao = chamar(get("/api/convites/" + codigo), paciente, 200);
        assertThat((List<String>) ler(comSessao, "$.acompanhamentos[*].titulo")).containsExactly("Ombro");

        String outroPapel = chamar(post("/api/convites/" + codigo + "/aceitar"), colega, 403);
        assertThat((String) ler(outroPapel, "$.codigo")).isEqualTo("CONVITE_DE_OUTRO_TIPO");
        String aceito = chamar(post("/api/convites/" + codigo + "/aceitar"), paciente, 200);
        assertThat((String) ler(aceito, "$.clinicaId")).isEqualTo(id);
        chamar(post("/api/convites/" + codigo + "/aceitar"), paciente, 410);

        List<String> situacoes = ler(chamar(get("/api/me/acompanhamentos"), paciente, 200),
                "$[?(@.id == '" + acompanhamento + "')].situacao");
        assertThat(situacoes).containsExactly("ATIVO");
        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((List<Boolean>) ler(painel, "$.pacientes[?(@.id == '" + paciente + "')].semConta")).containsExactly(false);
        assertThat((List<?>) ler(painel, "$.pacientes[?(@.nome == 'Paula Teixeira')]")).isEmpty();
    }

    @Test
    @DisplayName("aceitar com uma conta que já é paciente da clínica funde as duas fichas (CLI-A17)")
    void fusaoDeFichas() throws Exception {
        String id = clinica();
        String criado = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"novoPaciente\":{\"nome\":\"Nome Antigo\",\"email\":\"antigo@exemplo.com\"},\"titulo\":\"Coluna\"}"), dono, 201);
        String acompanhamento = ler(criado, "$.id");
        chamar(post("/api/convites/" + ler(criado, "$.convite.codigo") + "/aceitar"), paciente, 200);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((List<?>) ler(painel, "$.pacientes[?(@.nome == 'Nome Antigo')]")).isEmpty();
        assertThat((List<?>) ler(painel, "$.pacientes[?(@.id == '" + paciente + "')]")).hasSize(1);
        List<String> doPaciente = ler(chamar(get("/api/me/acompanhamentos"), paciente, 200), "$[*].id");
        assertThat(doPaciente).contains(acompanhamento);
    }

    @Test
    @DisplayName("biblioteca: nome único sem acento, vídeo só YouTube ou Vimeo, e excluir o já prescrito arquiva")
    void biblioteca() throws Exception {
        String id = clinica();
        String equilibrio = exercicio(id, "Equilíbrio");
        String erro = chamar(json(post("/api/clinicas/" + id + "/exercicios"), """
                {"nome":"equilibrio","instrucoes":"","video":"https://exemplo.com/v","minijogo":"PONG",
                 "tempos":{"series":0,"repeticoes":3,"ida":2.5,"volta":2,"descanso":10},"intervaloDias":31,
                 "posicao":{"nome":"De quatro","icone":"rocket"}}"""), dono, 400);
        Map<String, String> campos = ler(erro, "$.campos");
        assertThat(campos).containsOnlyKeys("nome", "instrucoes", "video", "minijogo", "series", "ida", "intervaloDias", "posicao");
        assertThat(campos.get("nome")).isEqualTo("Já há um exercício com esse nome nesta clínica.");

        String detalhe = chamar(get("/api/clinicas/" + id + "/exercicios/" + equilibrio), dono, 200);
        assertThat((String) ler(detalhe, "$.acoes.ida")).isEqualTo("Estenda");
        assertThat((String) ler(detalhe, "$.acoes.volta")).isEqualTo("Volta");
        assertThat((List<?>) ler(detalhe, "$.dificuldadePorSemana")).hasSize(8);
        assertThat((Object) ler(detalhe, "$.posicao")).isNull();
        String editado = chamar(json(put("/api/clinicas/" + id + "/exercicios/" + equilibrio), """
                {"nome":"Equilíbrio","instrucoes":"Fique num pé só.","minijogo":"BOLHA",
                 "tempos":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},"intervaloDias":1,
                 "posicao":{"nome":" De quatro ","icone":"sports_gymnastics"}}"""), dono, 200);
        assertThat((String) ler(editado, "$.posicao.nome")).isEqualTo("De quatro");
        assertThat((String) ler(editado, "$.posicao.icone")).isEqualTo("sports_gymnastics");
        chamar(get("/api/clinicas/" + id + "/exercicios/" + equilibrio), colega, 403);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/exercicios"), colega, 200), "$[*].nome")).containsExactly("Equilíbrio");

        String solto = exercicio(id, "Ponte");
        assertThat((Boolean) ler(chamar(delete("/api/clinicas/" + id + "/exercicios/" + solto), dono, 200), "$.arquivado")).isFalse();
        acompanhamentoAtivo(id, equilibrio);
        assertThat((Boolean) ler(chamar(delete("/api/clinicas/" + id + "/exercicios/" + equilibrio), dono, 200), "$.arquivado")).isTrue();
        assertThat((List<?>) ler(chamar(get("/api/clinicas/" + id + "/exercicios"), dono, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("criar sem preço para quem tem conta começa na hora, com os exercícios, numa transação só (ACO-A16, ACO-A18)")
    void criarComExercicios() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        // Sem conta de recebimento conectada, o preço é recusado (PAG-A02).
        String erro = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Joelho\",\"preco\":150}"), dono, 400);
        assertThat((String) ler(erro, "$.campos.preco")).contains("não recebe");

        String exercicio = exercicio(id, "Extensão");
        // Um exercício repetido derruba tudo: nem o acompanhamento nem o paciente novo nascem.
        String repetido = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"), """
                {"novoPaciente":{"nome":"Zé Ninguém","telefone":"31911112222"},"titulo":"Joelho","prescricoes":[%s,%s]}"""
                .formatted(prescricao(exercicio), prescricao(exercicio))), dono, 400);
        assertThat((String) ler(repetido, "$.campos['prescricoes.1']")).isEqualTo("Este exercício já está no acompanhamento.");
        assertThat((List<?>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.pacientes[?(@.nome == 'Zé Ninguém')]"))
                .isEmpty();

        String criado = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"), """
                {"pacienteVinculoId":"%s","titulo":"Joelho","prescricoes":[%s]}""".formatted(vinculo, prescricao(exercicio))), dono, 201);
        String acompanhamento = ler(criado, "$.id");
        assertThat((String) ler(criado, "$.situacao")).isEqualTo("ATIVO");
        assertThat((Object) ler(criado, "$.convite")).isNull();
        String visto = chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200);
        assertThat((String) ler(visto, "$.situacao")).isEqualTo("ATIVO");
        assertThat((Boolean) ler(visto, "$.prescricoes[0].estado.disponivel")).isTrue();
        assertThat((Boolean) ler(visto, "$.podeEditar")).isFalse();

        List<String> doPaciente = ler(chamar(get("/api/me/acompanhamentos"), paciente, 200), "$[*].id");
        assertThat(doPaciente).contains(acompanhamento);
        chamar(get("/api/acompanhamentos/" + acompanhamento), colega, 404);
    }

    @Test
    @DisplayName("execução: o intervalo bloqueia o dia seguinte, o feedback é pedido antes da próxima, e o painel o mostra")
    void execucaoEFeedback() throws Exception {
        String id = clinica();
        String acompanhamento = acompanhamentoAtivo(id, exercicio(id, "Agachamento"));
        String prescricao = ler(chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200), "$.prescricoes[0].id");

        String inicio = chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 200);
        assertThat((String) ler(inicio, "$.minijogo")).isEqualTo("BOLHA");
        String execucao = ler(inicio, "$.execucaoId");
        chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), colega, 404);
        chamar(json(post("/api/execucoes/concluir"), "{\"execucaoId\":\"" + execucao + "\"}"), paciente, 200);
        chamar(json(post("/api/execucoes/concluir"), "{\"execucaoId\":\"" + execucao + "\"}"), paciente, 200);

        // Feedback pendente vem antes do intervalo (ACO-A08).
        chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 409);
        chamar(json(post("/api/execucoes/" + execucao + "/feedback"), "{\"dificuldade\":7}"), paciente, 400);
        chamar(json(post("/api/execucoes/" + execucao + "/feedback"), "{\"dificuldade\":3,\"observacao\":\"Cansei\"}"), paciente, 200);
        String bloqueado = chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 409);
        assertThat((String) ler(bloqueado, "$.codigo")).isEqualTo("EXERCICIO_BLOQUEADO");

        // A adesão é a dos 7 dias completos antes de hoje (ENG-L1): a prescrição começou hoje,
        // então ainda não há execução prevista, e a de hoje não conta.
        String doPaciente = chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200);
        assertThat((String) ler(doPaciente, "$.prescricoes[0].ultimaExecucao")).isEqualTo(hoje);
        assertThat((String) ler(doPaciente, "$.prescricoes[0].posicao.nome")).isEqualTo("Sentado");
        assertThat((Integer) ler(doPaciente, "$.adesao.previstas")).isZero();
        assertThat((Object) ler(doPaciente, "$.adesao.percentual")).isNull();
        assertThat((Integer) ler(chamar(get("/api/me/streak"), paciente, 200), "$.atual")).isEqualTo(1);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((String) ler(painel, "$.meusAcompanhamentos[0].feedbacksNovos[0].observacao")).isEqualTo("Cansei");
        assertThat((Integer) ler(painel, "$.clinica.atencao.feedbacksNaoVistos")).isEqualTo(1);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200), "$.eventos[*].tipo"))
                .containsExactly("FEEDBACK");
        chamar(post("/api/feedbacks/" + execucao + "/visto"), colega, 404);
        chamar(post("/api/feedbacks/" + execucao + "/visto"), dono, 204);
        assertThat((Integer) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.clinica.atencao.feedbacksNaoVistos")).isZero();

        chamar(get("/api/acompanhamentos/" + acompanhamento + "/graficos"), paciente, 403);
        assertThat((List<?>) ler(chamar(get("/api/acompanhamentos/" + acompanhamento + "/graficos"), dono, 200), "$.adesaoPorSemana")).isNotEmpty();
    }

    @Test
    @DisplayName("RF11: com a permissão de acompanhamentos, o colega cria em nome de outro, muda e passa o acompanhamento, e o histórico registra (ACO-14, ACO-A11, ACO-A14)")
    void acompanhamentosDeOutros() throws Exception {
        String id = clinica();
        String vinculoColega = vinculoDoColega(id);
        String vinculoPaciente = vinculoDoPaciente(id);
        String exercicio = exercicio(id, "Ponte");
        String doDono = acompanhamentoAtivo(id, exercicio);
        String nomeDoDono = ler(chamar(get("/api/acompanhamentos/" + doDono), dono, 200), "$.profissional.nome");

        // Sem a permissão: ler o de outro é 404, mudar é 403 (ACO-A11), e a equipe para escolher também é 403.
        chamar(get("/api/acompanhamentos/" + doDono), colega, 404);
        chamar(json(put("/api/acompanhamentos/" + doDono), "{\"titulo\":\"Do colega\"}"), colega, 403);
        chamar(post("/api/acompanhamentos/" + doDono + "/finalizar"), colega, 403);
        chamar(json(put("/api/acompanhamentos/" + doDono + "/profissional"), "{\"profissionalVinculoId\":\"" + vinculoColega + "\"}"),
                colega, 403);
        chamar(get("/api/clinicas/" + id + "/profissionais-para-acompanhar"), colega, 403);
        String vinculoDono = ((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + dono + "')].vinculoId")).getFirst();
        chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"%s\",\"titulo\":\"Ombro\",\"profissionalVinculoId\":\"%s\"}".formatted(vinculoPaciente, vinculoDono)),
                colega, 403);

        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"),
                "{\"permissoes\":[\"ACOMPANHAMENTOS\"]}"), dono, 200);

        // Com ela, a próxima requisição já vale (CLI-A08): o colega vê e muda, e o histórico diz de quem era.
        String visto = chamar(get("/api/acompanhamentos/" + doDono), colega, 200);
        assertThat((Boolean) ler(visto, "$.podeEditar")).isTrue();
        assertThat((Boolean) ler(visto, "$.podeTrocarProfissional")).isTrue();
        assertThat((Boolean) ler(visto, "$.meu")).isFalse();
        chamar(json(put("/api/acompanhamentos/" + doDono), "{\"titulo\":\"Joelho direito\"}"), colega, 200);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.historico[*].acao"))
                .contains("renomeou o acompanhamento de " + nomeDoDono + ":");
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/profissionais-para-acompanhar"), colega, 200),
                "$[*].vinculoId")).containsExactlyInAnyOrder(vinculoDono, vinculoColega);

        // Criar em nome do dono, para o mesmo paciente que ele já acompanha, é recusado (ACO-A14).
        String duplicado = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"%s\",\"titulo\":\"Ombro\",\"profissionalVinculoId\":\"%s\"}".formatted(vinculoPaciente, vinculoDono)),
                colega, 400);
        assertThat((String) ler(duplicado, "$.campos.pacienteVinculoId")).contains("já tem um acompanhamento");

        // Passar ao próprio colega: quem conduz muda, o paciente vê o novo profissional, e o histórico registra.
        String passado = chamar(json(put("/api/acompanhamentos/" + doDono + "/profissional"),
                "{\"profissionalVinculoId\":\"" + vinculoColega + "\"}"), colega, 200);
        assertThat((String) ler(passado, "$.profissional.id")).isEqualTo(colega.toString());
        assertThat((Boolean) ler(passado, "$.meu")).isTrue();
        assertThat((List<String>) ler(chamar(get("/api/me/acompanhamentos"), paciente, 200),
                "$[?(@.id == '" + doDono + "')].profissional.id")).containsExactly(colega.toString());
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.historico[*].tipo"))
                .contains("TRATAMENTO_TRANSFERIDO");
        String deNovo = chamar(json(put("/api/acompanhamentos/" + doDono + "/profissional"),
                "{\"profissionalVinculoId\":\"" + vinculoColega + "\"}"), colega, 400);
        assertThat((String) ler(deNovo, "$.campos.profissionalVinculoId")).contains("já conduz");

        // O dono, agora sem acompanhamento com o paciente, volta a poder criar para si.
        chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculoPaciente + "\",\"titulo\":\"Ombro\"}"), dono, 201);

        // O colega cria em nome do dono para alguém novo: quem conduz é o dono, e a frase diz.
        String criado = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"novoPaciente\":{\"nome\":\"Lia Souza\",\"telefone\":\"31955556666\"},\"titulo\":\"Coluna\",\"profissionalVinculoId\":\"%s\"}"
                        .formatted(vinculoDono)), colega, 201);
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + ler(criado, "$.id")), dono, 200), "$.profissional.id"))
                .isEqualTo(dono.toString());
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.historico[*].acao"))
                .contains("criou Coluna, com " + nomeDoDono + ", para");

        // Sem a permissão de novo, o colega não passa o acompanhamento, nem o que conduz.
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"), "{\"permissoes\":[]}"), dono, 200);
        chamar(json(put("/api/acompanhamentos/" + doDono + "/profissional"), "{\"profissionalVinculoId\":\"" + vinculoDono + "\"}"),
                colega, 403);
        assertThat((Boolean) ler(chamar(get("/api/acompanhamentos/" + doDono), colega, 200), "$.podeTrocarProfissional")).isFalse();
    }

    @Test
    @DisplayName("RF35: o responsável passa a posse, que só muda no aceite (CLI-A12); antes disso ele não desabilita a conta (CLI-A11)")
    void posseDaClinica() throws Exception {
        String id = clinica();
        String vinculoColega = vinculoDoColega(id);
        String vinculoDono = ((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + dono + "')].vinculoId")).getFirst();

        // CLI-A11: responsável por uma clínica, a conta não se desabilita.
        assertThat((String) ler(desabilitar(dono, 409), "$.codigo")).isEqualTo("RESPONSAVEL_POR_CLINICA");

        // Só o responsável propõe, e só para outro profissional ativo.
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoDono + "\"}"), colega, 403);
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoDono + "\"}"), dono, 400);
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + UUID.randomUUID() + "\"}"), dono, 400);
        String detalhe = chamar(get("/api/clinicas/" + id + "/profissionais/" + vinculoColega), dono, 200);
        assertThat((Boolean) ler(detalhe, "$.podePassarPosse")).isTrue();
        assertThat((Object) ler(detalhe, "$.posse")).isNull();

        // Proposta e recusa: nada muda.
        String proposta = chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 201);
        assertThat((String) ler(proposta, "$.paraVinculoId")).isEqualTo(vinculoColega);
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 409);
        assertThat((String) ler(chamar(get("/api/clinicas/" + id + "/profissionais/" + vinculoColega), dono, 200), "$.posse.id"))
                .isEqualTo((String) ler(proposta, "$.id"));
        List<String> recebidas = ler(chamar(get("/api/me/posses"), colega, 200), "$[?(@.clinicaId == '" + id + "')].id");
        assertThat(recebidas).containsExactly((String) ler(proposta, "$.id"));
        assertThat((List<?>) ler(chamar(get("/api/me/posses"), dono, 200), "$")).isEmpty();
        chamar(post("/api/me/posses/" + recebidas.getFirst() + "/aceitar"), dono, 404);
        chamar(post("/api/me/posses/" + recebidas.getFirst() + "/recusar"), colega, 204);
        chamar(post("/api/me/posses/" + recebidas.getFirst() + "/aceitar"), colega, 404);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.clinica.cargo.responsavel")).isTrue();

        // Cancelar também não muda nada; desativar quem recebia cancela a proposta.
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 201);
        chamar(delete("/api/clinicas/" + id + "/posse"), colega, 403);
        chamar(delete("/api/clinicas/" + id + "/posse"), dono, 204);
        chamar(delete("/api/clinicas/" + id + "/posse"), dono, 404);
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 201);
        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/desativar"), dono, 204);
        assertThat((List<?>) ler(chamar(get("/api/me/posses"), colega, 200), "$")).isEmpty();
        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/reativar"), dono, 204);
        assertThat((Object) ler(chamar(get("/api/clinicas/" + id + "/profissionais/" + vinculoColega), dono, 200), "$.posse")).isNull();

        // O aceite troca o responsável: o colega vira dono, e o antigo fica na equipe sem permissões.
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 201);
        String posse = ((List<String>) ler(chamar(get("/api/me/posses"), colega, 200), "$[*].id")).getFirst();
        chamar(post("/api/me/posses/" + posse + "/aceitar"), colega, 204);
        String painelDoColega = chamar(get("/api/clinicas/" + id + "/painel"), colega, 200);
        assertThat((Boolean) ler(painelDoColega, "$.clinica.cargo.responsavel")).isTrue();
        assertThat((String) ler(painelDoColega, "$.dados.responsavel")).isEqualTo("Fisio Dois");
        assertThat((List<String>) ler(painelDoColega, "$.historico[?(@.tipo == 'POSSE_PASSADA')].acao"))
                .containsExactly("aceitou a posse da clínica, passada por");
        String painelDoDono = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((Boolean) ler(painelDoDono, "$.clinica.cargo.responsavel")).isFalse();
        assertThat((List<?>) ler(painelDoDono, "$.clinica.cargo.permissoes")).isEmpty();
        // Agora quem não desabilita é o colega; o antigo responsável já pode.
        assertThat((String) ler(desabilitar(colega, 409), "$.codigo")).isEqualTo("RESPONSAVEL_POR_CLINICA");
        chamar(json(post("/api/clinicas/" + id + "/posse"), "{\"paraVinculoId\":\"" + vinculoColega + "\"}"), dono, 403);
    }

    @Test
    @DisplayName("finalizar: só uma vez, e o acompanhamento finalizado não volta")
    void finalizar() throws Exception {
        String id = clinica();
        String primeiro = acompanhamentoAtivo(id, exercicio(id, "Ponte"));
        String finalizado = chamar(post("/api/acompanhamentos/" + primeiro + "/finalizar"), dono, 200);
        assertThat((String) ler(finalizado, "$.situacao")).isEqualTo("FINALIZADO");
        chamar(post("/api/acompanhamentos/" + primeiro + "/finalizar"), dono, 403);
    }

    @Test
    @DisplayName("modo seguro: o paciente aparece pelo primeiro nome e a inicial, sem contato nem foto (IDE-18)")
    void modoSeguro() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        assertThat((String) ler(chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculo), dono, 200), "$.email")).isNotNull();
        assertThat((Boolean) ler(chamar(json(put("/api/me/modo-seguro"), "{\"ligado\":true}"), dono, 200), "$.ligado")).isTrue();
        assertThat((Boolean) ler(chamar(get("/api/me"), dono, 200), "$.modoSeguro")).isTrue();

        String detalhe = chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculo), dono, 200);
        assertThat((String) ler(detalhe, "$.nome")).isEqualTo("Paciente U.");
        assertThat((Object) ler(detalhe, "$.email")).isNull();
        assertThat((Object) ler(detalhe, "$.telefone")).isNull();
        chamar(json(put("/api/me/modo-seguro"), "{\"ligado\":true}"), paciente, 403);
    }

    @Test
    @DisplayName("estatísticas (RF22): da permissão de clínica, contadas na hora, com doze meses sempre")
    void estatisticas() throws Exception {
        String id = clinica();
        acompanhamentoAtivo(id, exercicio(id, "Ponte"));
        String vinculo = vinculoDoPaciente(id);
        // Um que ainda espera o paciente não conta como ativo.
        chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"novoPaciente\":{\"nome\":\"Rui Prado\",\"telefone\":\"31933334444\"},\"titulo\":\"Espera\"}"), dono, 201);

        String e = chamar(get("/api/clinicas/" + id + "/estatisticas"), dono, 200);
        assertThat((Integer) ler(e, "$.acompanhamentos.ativos")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.acompanhamentos.iniciadosNoMes")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.pacientes.emAcompanhamento")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.equipe.total")).isEqualTo(2);
        assertThat((Integer) ler(e, "$.equipe.atendendo")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.exercicios.publicados")).isEqualTo(1);
        assertThat((List<?>) ler(e, "$.iniciadosPorMes")).hasSize(12);
        assertThat((String) ler(e, "$.iniciadosPorMes[11].mes")).isEqualTo(hoje.substring(0, 7));
        assertThat((Integer) ler(e, "$.porProfissional[0].ativos")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.pacientes.pedidosPendentes")).isZero();

        chamar(get("/api/clinicas/" + id + "/estatisticas"), colega, 403);
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoDoColega(id) + "/permissoes"),
                "{\"permissoes\":[\"CLINICA\"]}"), dono, 200);
        String doColega = chamar(get("/api/clinicas/" + id + "/estatisticas"), colega, 200);
        assertThat((Object) ler(doColega, "$.pacientes.pedidosPendentes")).isNull();
    }
}
