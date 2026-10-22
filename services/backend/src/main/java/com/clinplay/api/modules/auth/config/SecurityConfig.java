package com.clinplay.api.modules.auth.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import lombok.RequiredArgsConstructor;

/**
 * API stateless: toda requisição se identifica pelo {@code Authorization: Bearer}
 * emitido pelo Supabase, validado contra o JWKS. Nenhuma sessão no servidor — é o que
 * permite que web e um futuro app Flutter usem exatamente o mesmo backend.
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final UsuarioJwtConverter jwtConverter;

    /** Aceita uma lista separada por vírgula, para dev e produção conviverem. */
    @Value("${FRONTEND_URL:http://localhost:5173}")
    private String frontendUrls;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/conselhos").permitAll()
                        /* A página do convite abre pelo link, antes de a pessoa ter conta
                           (CLI-L1). Só leitura, e sem dado de saúde para quem não tem sessão
                           (`ConviteService.pagina`). Aceitar exige sessão, pelo `anyRequest`. */
                        .requestMatchers(HttpMethod.GET, "/api/convites/*").permitAll()
                        /* O aviso do Mercado Pago não traz token nosso. Aberto, e por isso
                           sem poder nenhum: ele só dispara uma CONSULTA ao Mercado Pago com a
                           credencial da clínica, e é a resposta dela que muda o pagamento
                           (`AvisosDoMercadoPago`). Só POST, só este caminho. */
                        .requestMatchers(HttpMethod.POST, "/api/webhooks/mercadopago").permitAll()
                        // Provisionamento: quem ainda não tem perfil só alcança este endpoint.
                        .requestMatchers(HttpMethod.POST, "/api/perfil").authenticated()
                        // Ler o próprio estado é o que permite ao app dizer "conta em análise"
                        // em vez de mostrar um 403 sem explicação.
                        .requestMatchers(HttpMethod.GET, "/api/me").authenticated()
                        // Reativar é a ÚNICA escrita que uma conta desabilitada alcança, e
                        // precisa de regra própria: ela carrega ROLE_INATIVO, que o
                        // `anyRequest` abaixo recusa. Sem esta linha o botão de reativar
                        // responde 403 e a conta fica presa fora do produto.
                        .requestMatchers(HttpMethod.POST, "/api/me/reativar").hasRole("INATIVO")
                        /* Tudo o que administra vive sob um prefixo só, e a exigência de
                           papel é escrita UMA vez. Espalhá-la por endpoint faria o
                           próximo que alguém acrescentar nascer aberto para qualquer
                           conta ativa, e ninguém notaria até alguém tentar. */
                        .requestMatchers("/api/admin/**").hasRole("ADMINISTRADOR")
                        .anyRequest()
                        .hasAnyRole("PACIENTE", "FISIOTERAPEUTA", "ADMINISTRADOR"))
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter)));

        return http.build();
    }

    /** Só o frontend web passa por CORS; app nativo não é afetado. */
    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(frontendUrls.split(","))
                .map(String::trim)
                .filter(origem -> !origem.isEmpty())
                .toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

}
