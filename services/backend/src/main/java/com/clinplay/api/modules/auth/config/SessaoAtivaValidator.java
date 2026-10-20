package com.clinplay.api.modules.auth.config;

import java.util.UUID;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

import com.clinplay.api.modules.auth.SessaoAutenticada;
import com.clinplay.api.modules.auth.UsuarioAutenticado;
import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;

import lombok.RequiredArgsConstructor;

/**
 * Recusa o token cuja sessão já foi encerrada.
 *
 * <p><b>Existe porque assinatura válida não quer dizer sessão válida.</b> O JWT do Supabase
 * é autocontido: encerrar a sessão no GoTrue impede o aparelho de renová-lo, mas o token
 * que ele já tem continua assinado e dentro da validade por até uma hora. Sem esta
 * checagem, "encerrar sessão" só valeria depois dessa hora — e numa conta invadida é
 * exatamente a hora que importa. Com ela, o aparelho derrubado recebe 401 na requisição
 * seguinte, igual a um token vencido.
 *
 * <p><b>Como entra na cadeia:</b> o Spring Boot aplica todo bean
 * {@code OAuth2TokenValidator<Jwt>} ao {@code JwtDecoder} que ele monta a partir das
 * propriedades, somado aos validadores de expiração, emissor e audiência
 * ({@code JwtDecoderConfiguration} do Boot 4.1). Por isso não há linha no
 * {@code SecurityConfig}: a regra vale para toda requisição com {@code Bearer}, inclusive
 * nas rotas públicas, e nenhum endpoint novo nasce fora dela. O
 * {@code SessaoControllerSegurancaTest} prova que o encaixe acontece de verdade.
 *
 * <p>Roda ANTES do {@link UsuarioJwtConverter}, então token de sessão encerrada nem chega a
 * consultar papel e status. O custo é uma busca por chave primária por requisição, a mesma
 * troca que o converter já faz: pagar uma consulta para a revogação valer no request
 * seguinte.
 *
 * <p><b>Banco fora do ar não vira 401.</b> A exceção de acesso a dados sobe como erro de
 * servidor, e é de propósito: 401 faria o cliente deslogar todo mundo num soluço do banco,
 * e 500 só falha aquela requisição.
 */
@Component
@RequiredArgsConstructor
public class SessaoAtivaValidator implements OAuth2TokenValidator<Jwt> {

    static final String SESSAO_ENCERRADA = "A sessão deste token foi encerrada.";

    private final SessaoRepository sessoes;

    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        UUID usuario;
        UUID sessao;
        try {
            usuario = UsuarioAutenticado.id(jwt);
            sessao = SessaoAutenticada.id(jwt);
        } catch (InvalidBearerTokenException e) {
            return falha(e.getMessage());
        }

        return sessoes.estaAtiva(sessao, usuario)
                ? OAuth2TokenValidatorResult.success()
                : falha(SESSAO_ENCERRADA);
    }

    private static OAuth2TokenValidatorResult falha(String descricao) {
        return OAuth2TokenValidatorResult.failure(
                new OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN, descricao, null));
    }

}
