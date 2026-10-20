package com.clinplay.api.modules.auth.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.UUID;
import java.util.function.Consumer;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;

/** A decisão do validador, claim a claim. O encaixe no decoder está no teste de segurança. */
@ExtendWith(MockitoExtension.class)
class SessaoAtivaValidatorTest {

    @Mock
    private SessaoRepository sessoes;

    @InjectMocks
    private SessaoAtivaValidator validador;

    private static final UUID USUARIO = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID SESSAO = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");

    private static Jwt token(Consumer<Jwt.Builder> ajuste) {
        Jwt.Builder builder = Jwt.withTokenValue("token")
                .header("alg", "ES256")
                .subject(USUARIO.toString())
                .claim("session_id", SESSAO.toString())
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600));
        ajuste.accept(builder);
        return builder.build();
    }

    @Test
    @DisplayName("sessão ativa passa")
    void ativaPassa() {
        when(sessoes.estaAtiva(SESSAO, USUARIO)).thenReturn(true);

        assertThat(validador.validate(token(t -> { })).hasErrors()).isFalse();
    }

    @Test
    @DisplayName("sessão encerrada é invalid_token, mesmo com assinatura e validade em dia")
    void encerradaFalha() {
        when(sessoes.estaAtiva(SESSAO, USUARIO)).thenReturn(false);

        OAuth2TokenValidatorResult resultado = validador.validate(token(t -> { }));

        assertThat(resultado.getErrors()).singleElement().satisfies(erro -> {
            assertThat(erro.getErrorCode()).isEqualTo("invalid_token");
            assertThat(erro.getDescription()).isEqualTo(SessaoAtivaValidator.SESSAO_ENCERRADA);
        });
    }

    @Test
    @DisplayName("token sem session_id é recusado sem consultar o banco")
    void semClaimFalha() {
        OAuth2TokenValidatorResult resultado =
                validador.validate(token(t -> t.claims(claims -> claims.remove("session_id"))));

        /* Deixar passar criaria um token que nenhuma revogação alcança. */
        assertThat(resultado.getErrors()).extracting(OAuth2Error::getErrorCode)
                .containsExactly("invalid_token");
        verify(sessoes, never()).estaAtiva(any(), any());
    }

    @Test
    @DisplayName("session_id que não é UUID é recusado")
    void claimMalformadoFalha() {
        OAuth2TokenValidatorResult resultado =
                validador.validate(token(t -> t.claim("session_id", "' or 1=1 --")));

        assertThat(resultado.hasErrors()).isTrue();
        verify(sessoes, never()).estaAtiva(any(), any());
    }

    @Test
    @DisplayName("sub que não é UUID é recusado")
    void subMalformadoFalha() {
        OAuth2TokenValidatorResult resultado = validador.validate(token(t -> t.subject("admin")));

        assertThat(resultado.hasErrors()).isTrue();
        verify(sessoes, never()).estaAtiva(any(), any());
    }

}
