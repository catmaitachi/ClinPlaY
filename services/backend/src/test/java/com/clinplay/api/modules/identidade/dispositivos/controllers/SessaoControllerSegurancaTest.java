package com.clinplay.api.modules.identidade.dispositivos.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.clinplay.api.modules.auth.config.SecurityConfig;
import com.clinplay.api.modules.auth.config.SessaoAtivaValidator;
import com.clinplay.api.modules.auth.config.UsuarioJwtConverter;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;
import com.clinplay.api.modules.identidade.dispositivos.services.SessaoService;
import com.clinplay.api.modules.shared.models.Origem;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;

/**
 * A cadeia de segurança DE VERDADE, sem banco: o {@code SecurityConfig} do projeto, o
 * {@code JwtDecoder} que o Spring Boot monta a partir do {@code application.properties}, o
 * {@code UsuarioJwtConverter} e o controller — só os repositórios são dublês.
 *
 * <p><b>Os tokens são assinados em ES256 e verificados por um JWKS servido por HTTP</b>,
 * com emissor e audiência iguais aos do Supabase. É o que torna o teste honesto sobre a
 * pergunta que um teste de unidade não responde: o {@link SessaoAtivaValidator} está MESMO
 * dentro do decoder, ao lado — e não no lugar — dos validadores de expiração, emissor e
 * audiência? O {@code jwt()} do spring-security-test pularia o decoder inteiro e deixaria
 * essa pergunta sem resposta.
 */
@WebMvcTest(SessaoController.class)
@Import({ SecurityConfig.class, UsuarioJwtConverter.class, SessaoAtivaValidator.class, SessaoService.class })
class SessaoControllerSegurancaTest {

    private static final ECKey CHAVE = gerarChave();
    private static final HttpServer JWKS = servirJwks(CHAVE);
    private static final String SUPABASE_URL = "http://127.0.0.1:" + JWKS.getAddress().getPort();

    private static final UUID USUARIO = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID APARELHO_A = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
    private static final UUID APARELHO_B = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");

    private static final String CHROME_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            + "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

    /** O {@code application.properties} monta emissor e JWKS a partir desta variável. */
    @DynamicPropertySource
    static void supabase(DynamicPropertyRegistry propriedades) {
        propriedades.add("SUPABASE_URL", () -> SUPABASE_URL);
    }

    @AfterAll
    static void pararJwks() {
        JWKS.stop(0);
    }

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private SessaoRepository sessoes;

    @MockitoBean
    private UsuarioRepository usuarios;

    @BeforeEach
    void contaAtiva() {
        when(usuarios.findById(USUARIO)).thenReturn(Optional.of(conta(StatusConta.ATIVO)));
    }

    // ---------------------------------------------------------------- o fluxo inteiro

    @Test
    @DisplayName("o aparelho derrubado perde o acesso NA REQUISIÇÃO SEGUINTE, em qualquer rota")
    void aparelhoDerrubadoPerdeAcesso() throws Exception {
        Set<UUID> ativas = ConcurrentHashMap.newKeySet();
        ativas.addAll(List.of(APARELHO_A, APARELHO_B));
        when(sessoes.estaAtiva(any(), eq(USUARIO))).thenAnswer(i -> ativas.contains(i.getArgument(0)));
        when(sessoes.encerrar(any(), eq(USUARIO))).thenAnswer(i -> ativas.remove(i.getArgument(0)));
        when(sessoes.listarDoUsuario(USUARIO)).thenReturn(List.of());

        String tokenA = token(APARELHO_A);
        String tokenB = token(APARELHO_B);

        mvc.perform(comToken(get("/api/me/dispositivos"), tokenB)).andExpect(status().isOk());

        mvc.perform(comToken(delete("/api/me/dispositivos/{id}", APARELHO_B), tokenA))
                .andExpect(status().isNoContent());

        /* O token de B continua com assinatura válida e longe de expirar. Quem o recusa é
           o validador, e o `invalid_token` é o mesmo de um token vencido — o cliente já
           sabe tratar. */
        mvc.perform(comToken(get("/api/me/dispositivos"), tokenB))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, containsString("invalid_token")));

        /* Uma rota que nem é deste módulo: a recusa acontece no decoder, antes de existir
           controller, então nenhum endpoint escapa dela. */
        mvc.perform(comToken(get("/api/me"), tokenB)).andExpect(status().isUnauthorized());

        mvc.perform(comToken(get("/api/me/dispositivos"), tokenA)).andExpect(status().isOk());
    }

    // ---------------------------------------------------------------- autenticação

    @Test
    @DisplayName("sem token, 401")
    void semToken() throws Exception {
        mvc.perform(get("/api/me/dispositivos")).andExpect(status().isUnauthorized());

        verifyNoInteractions(sessoes);
    }

    @Test
    @DisplayName("sessão encerrada é recusada antes de consultar papel e status")
    void sessaoEncerradaNaoChegaAoConverter() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(false);

        mvc.perform(comToken(get("/api/me/dispositivos"), token(APARELHO_A)))
                .andExpect(status().isUnauthorized());

        verify(usuarios, never()).findById(any());
        verify(sessoes, never()).listarDoUsuario(any());
    }

    @Test
    @DisplayName("token sem session_id é recusado: nenhuma revogação o alcançaria")
    void semSessionId() throws Exception {
        mvc.perform(comToken(get("/api/me/dispositivos"), token(USUARIO, null, c -> { })))
                .andExpect(status().isUnauthorized());

        verify(sessoes, never()).estaAtiva(any(), any());
    }

    @Test
    @DisplayName("o validador SOMA aos padrões: emissor errado cai mesmo com sessão ativa")
    void emissorErrado() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);

        mvc.perform(comToken(get("/api/me/dispositivos"),
                        token(USUARIO, APARELHO_A, c -> c.issuer("https://outro-projeto.supabase.co/auth/v1"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("o validador SOMA aos padrões: token vencido cai mesmo com sessão ativa")
    void tokenVencido() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        Instant duasHorasAtras = Instant.now().minusSeconds(7200);

        mvc.perform(comToken(get("/api/me/dispositivos"), token(USUARIO, APARELHO_A, c -> c
                        .issueTime(Date.from(duasHorasAtras))
                        .expirationTime(Date.from(duasHorasAtras.plusSeconds(3600))))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("banco fora do ar é erro de servidor, não 401 que deslogaria todo mundo")
    void bancoForaNaoDesloga() {
        when(sessoes.estaAtiva(any(), any()))
                .thenThrow(new DataAccessResourceFailureException("banco fora do ar"));

        assertThatThrownBy(() -> mvc.perform(comToken(get("/api/me/dispositivos"), token(APARELHO_A))))
                .satisfies(erro -> assertThat(NestedExceptionUtils.getMostSpecificCause(erro))
                        .isInstanceOf(DataAccessResourceFailureException.class));
    }

    // ---------------------------------------------------------------- autorização

    @Test
    @DisplayName("sem perfil, 403: gerenciar dispositivos é de conta ativa")
    void semPerfil() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        when(usuarios.findById(USUARIO)).thenReturn(Optional.empty());

        mvc.perform(comToken(get("/api/me/dispositivos"), token(APARELHO_A)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("conta desabilitada, 403")
    void contaInativa() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        when(usuarios.findById(USUARIO)).thenReturn(Optional.of(conta(StatusConta.INATIVO)));

        mvc.perform(comToken(post("/api/me/dispositivos/encerrar-outros"), token(APARELHO_A)))
                .andExpect(status().isForbidden());

        verify(sessoes, never()).encerrarOutras(any(), any());
    }

    @Test
    @DisplayName("a sessão de outra conta é inalcançável: o delete leva o dono DO TOKEN, e dá 404")
    void sessaoDeOutraConta() throws Exception {
        UUID sessaoAlheia = UUID.randomUUID();
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        when(sessoes.encerrar(sessaoAlheia, USUARIO)).thenReturn(false);

        mvc.perform(comToken(delete("/api/me/dispositivos/{id}", sessaoAlheia), token(APARELHO_A)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("DISPOSITIVO_NAO_ENCONTRADO"));

        verify(sessoes).encerrar(sessaoAlheia, USUARIO);
    }

    // ---------------------------------------------------------------- contrato

    @Test
    @DisplayName("listar marca a atual e não devolve o User-Agent cru")
    void listar() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        when(sessoes.listarDoUsuario(USUARIO)).thenReturn(List.of(
                new Sessao(APARELHO_B, new Origem("200.10.20.30", CHROME_WINDOWS),
                        Instant.parse("2026-09-01T12:00:00Z"), Instant.parse("2026-09-17T08:00:00Z")),
                new Sessao(APARELHO_A, new Origem("177.1.2.3", null),
                        Instant.parse("2026-09-10T12:00:00Z"), Instant.parse("2026-09-10T12:00:00Z"))));

        mvc.perform(comToken(get("/api/me/dispositivos"), token(APARELHO_A)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(APARELHO_A.toString()))
                .andExpect(jsonPath("$[0].atual").value(true))
                .andExpect(jsonPath("$[0].dispositivo.tipo").value("DESCONHECIDO"))
                .andExpect(jsonPath("$[1].atual").value(false))
                .andExpect(jsonPath("$[1].dispositivo.tipo").value("COMPUTADOR"))
                .andExpect(jsonPath("$[1].dispositivo.navegador").value("Chrome"))
                .andExpect(jsonPath("$[1].dispositivo.sistema").value("Windows"))
                .andExpect(jsonPath("$[1].ip").value("200.10.20.30"))
                .andExpect(jsonPath("$[1].ultimoAcesso").value("2026-09-17T08:00:00Z"))
                .andExpect(content().string(not(containsString("Mozilla"))));
    }

    @Test
    @DisplayName("encerrar a sessão atual é 409, e nada é apagado")
    void encerrarAtual() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);

        mvc.perform(comToken(delete("/api/me/dispositivos/{id}", APARELHO_A), token(APARELHO_A)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("DISPOSITIVO_ATUAL"));

        verify(sessoes, never()).encerrar(any(), any());
    }

    @Test
    @DisplayName("id que não é UUID é 404 no formato da API, e não 500")
    void idMalformado() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);

        mvc.perform(comToken(delete("/api/me/dispositivos/{id}", "1' or '1'='1"), token(APARELHO_A)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("DISPOSITIVO_NAO_ENCONTRADO"));

        verify(sessoes, never()).encerrar(any(), any());
    }

    @Test
    @DisplayName("encerrar as outras mantém a sessão do token e devolve a contagem")
    void encerrarOutras() throws Exception {
        when(sessoes.estaAtiva(APARELHO_A, USUARIO)).thenReturn(true);
        when(sessoes.encerrarOutras(USUARIO, APARELHO_A)).thenReturn(2);

        mvc.perform(comToken(post("/api/me/dispositivos/encerrar-outros"), token(APARELHO_A)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.encerradas").value(2));

        verify(sessoes).encerrarOutras(USUARIO, APARELHO_A);
    }

    // ---------------------------------------------------------------- apoio

    private static Usuario conta(StatusConta status) {
        return Paciente.builder()
                .id(USUARIO)
                .email("alguem@exemplo.com")
                .nome("Alguém de Teste")
                .telefone("(31) 99999-0000")
                .nascimento(LocalDate.of(1990, 1, 1))
                .status(status)
                .build();
    }

    private static MockHttpServletRequestBuilder comToken(MockHttpServletRequestBuilder requisicao, String token) {
        return requisicao.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private static String token(UUID sessao) throws JOSEException {
        return token(USUARIO, sessao, c -> { });
    }

    /** Um access token no formato do GoTrue, assinado com a chave publicada no JWKS. */
    private static String token(UUID usuario, UUID sessao, Consumer<JWTClaimsSet.Builder> ajuste)
            throws JOSEException {
        Instant agora = Instant.now();
        JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder()
                .issuer(SUPABASE_URL + "/auth/v1")
                .audience("authenticated")
                .subject(usuario.toString())
                .claim("email", "alguem@exemplo.com")
                .claim("role", "authenticated")
                .issueTime(Date.from(agora))
                .expirationTime(Date.from(agora.plusSeconds(3600)));
        if (sessao != null) {
            claims.claim("session_id", sessao.toString());
        }
        ajuste.accept(claims);

        SignedJWT jwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.ES256)
                        .keyID(CHAVE.getKeyID())
                        .type(JOSEObjectType.JWT)
                        .build(),
                claims.build());
        jwt.sign(new ECDSASigner(CHAVE));
        return jwt.serialize();
    }

    private static ECKey gerarChave() {
        try {
            return new ECKeyGenerator(Curve.P_256).keyID("chave-de-teste").generate();
        } catch (JOSEException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Publica só a parte pública, no mesmo caminho que o Supabase usa. */
    private static HttpServer servirJwks(ECKey chave) {
        try {
            HttpServer servidor = HttpServer.create(
                    new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            byte[] corpo = new JWKSet(chave.toPublicJWK()).toString().getBytes(StandardCharsets.UTF_8);

            servidor.createContext("/auth/v1/.well-known/jwks.json", troca -> {
                troca.getResponseHeaders().add("Content-Type", "application/json");
                troca.sendResponseHeaders(200, corpo.length);
                try (OutputStream saida = troca.getResponseBody()) {
                    saida.write(corpo);
                }
            });
            servidor.start();
            return servidor;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

}
